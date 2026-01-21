/**
 * Hybrid Recommendation Engine
 * Combines criteria-based, collaborative filtering, and amenities-based scoring
 * Provides explainable recommendations with detailed scoring breakdowns
 *
 * Architecture:
 * - Criteria Scoring: 40% - User preferences vs property features
 * - Collaborative Filtering: 35% - Similar users' interests
 * - Amenities Scoring: 25% - Feature/amenities match
 */

import {
  UserProfile,
  Property,
  PropertyRecommendation,
  RecommendationConfig,
  DEFAULT_RECOMMENDATION_CONFIG,
  PropertyInteraction,
  ScoringBreakdown,
  UserInteractionSummary,
} from './types';
import { calculateCriteriaScore } from './criteriaScoring';
import { calculateAmenitiesScore } from './amenitiesScoring';
import {
  buildUserInteractionSummary,
  findSimilarUsers,
  calculateCollaborativeScore,
  getCandidatePropertiesFromSimilarUsers,
} from './collaborativeFiltering';

/**
 * Main hybrid recommendation engine class
 * Orchestrates the recommendation process and combines multiple scoring approaches
 */
export class HybridRecommendationEngine {
  private config: RecommendationConfig;

  constructor(config: Partial<RecommendationConfig> = {}) {
    // Validate weights sum to 1
    const mergedConfig = { ...DEFAULT_RECOMMENDATION_CONFIG, ...config };

    const weightSum =
      mergedConfig.criteriaWeight +
      mergedConfig.collaborativeWeight +
      mergedConfig.amenitiesWeight;

    if (Math.abs(weightSum - 1.0) > 0.01) {
      console.warn(
        `Warning: Recommendation weights sum to ${weightSum.toFixed(2)}, normalizing to 1.0`
      );

      // Normalize weights proportionally
      const factor = 1.0 / weightSum;
      mergedConfig.criteriaWeight *= factor;
      mergedConfig.collaborativeWeight *= factor;
      mergedConfig.amenitiesWeight *= factor;
    }

    this.config = mergedConfig;
  }

  /**
   * Main recommendation method
   * Generates hybrid recommendations for a user
   *
   * @param userId - Target user ID
   * @param userProfile - User's preferences and profile
   * @param availableProperties - All properties to consider
   * @param userInteractions - User's interaction history
   * @param allUsersInteractions - All users' interactions (for collaborative filtering)
   * @returns Array of recommendations sorted by score
   */
  public async getRecommendations(
    userId: string,
    userProfile: UserProfile,
    availableProperties: Property[],
    userInteractions: PropertyInteraction[],
    allUsersInteractions: Map<string, PropertyInteraction[]>
  ): Promise<PropertyRecommendation[]> {
    // Build interaction summaries
    const userSummary = buildUserInteractionSummary(userId, userInteractions);
    const allUsersSummaries = new Map<string, UserInteractionSummary>();

    allUsersInteractions.forEach((interactions, otherUserId) => {
      allUsersSummaries.set(otherUserId, buildUserInteractionSummary(otherUserId, interactions));
    });

    // Find similar users for collaborative filtering
    const similarUsers = findSimilarUsers(
      userId,
      allUsersSummaries,
      this.config.minSimilarityThreshold
    );

    // Get similar users' summaries
    const similarUsersSummaries = similarUsers
      .map((su) => allUsersSummaries.get(su.similar_user_id))
      .filter((summary): summary is UserInteractionSummary => summary !== undefined);

    // Get candidate properties for collaborative filtering
    const collaborativeCandidates =
      similarUsersSummaries.length > 0
        ? getCandidatePropertiesFromSimilarUsers(similarUsersSummaries, userSummary)
        : new Set();

    // Filter and score properties
    const recommendations: PropertyRecommendation[] = [];

    availableProperties.forEach((property) => {
      // Filter: Skip properties user already interacted with
      if (userSummary.interactionWeights.has(property.id)) {
        return;
      }

      // Calculate scores for each component
      const criteriaScore = calculateCriteriaScore(property, userProfile);
      const amenitiesScore = calculateAmenitiesScore(property, userProfile);

      // Calculate collaborative score
      let collaborativeResult = { score: 0, reasoning: [] };
      const similarUserScores = similarUsers.map((su) => su.similarity_score);

      if (similarUsersSummaries.length > 0) {
        collaborativeResult = calculateCollaborativeScore(
          property.id,
          userSummary,
          similarUsersSummaries,
          similarUserScores
        );
      }

      // Skip properties with very low criteria match (hard constraint)
      if (criteriaScore.score < 0.3) {
        return;
      }

      // Calculate hybrid score (weighted combination)
      const hybridScore =
        criteriaScore.score * this.config.criteriaWeight +
        collaborativeResult.score * this.config.collaborativeWeight +
        amenitiesScore.score * this.config.amenitiesWeight;

      // Build scoring breakdown for explainability
      const breakdown: ScoringBreakdown = {
        criteriaScore: criteriaScore.score,
        collaborativeScore: collaborativeResult.score,
        amenitiesScore: amenitiesScore.score,
        hybridScore,
        reasoning: {
          criteria: criteriaScore.reasoning,
          collaborative: collaborativeResult.reasoning,
          amenities: amenitiesScore.reasoning,
        },
      };

      recommendations.push({
        property,
        score: hybridScore,
        breakdown,
        rank: 0, // Will be set after sorting
      });
    });

    // Sort by score (descending)
    recommendations.sort((a, b) => b.score - a.score);

    // Limit results and assign ranks
    const limitedRecommendations = recommendations.slice(0, this.config.maxResults);
    limitedRecommendations.forEach((rec, idx) => {
      rec.rank = idx + 1;
    });

    return limitedRecommendations;
  }

  /**
   * Get recommendations with diversity boost
   * Ensures variety in property types and locations
   *
   * @param userId - Target user ID
   * @param userProfile - User's preferences
   * @param availableProperties - All properties
   * @param userInteractions - User's interactions
   * @param allUsersInteractions - All users' interactions
   * @param diversityFactor - How much to prioritize diversity (0-1)
   * @returns Diversified recommendations
   */
  public async getRecommendationsWithDiversity(
    userId: string,
    userProfile: UserProfile,
    availableProperties: Property[],
    userInteractions: PropertyInteraction[],
    allUsersInteractions: Map<string, PropertyInteraction[]>,
    diversityFactor: number = 0.2
  ): Promise<PropertyRecommendation[]> {
    const baseRecommendations = await this.getRecommendations(
      userId,
      userProfile,
      availableProperties,
      userInteractions,
      allUsersInteractions
    );

    if (baseRecommendations.length === 0) return [];

    // Apply diversity boost
    const diversified: PropertyRecommendation[] = [];
    const selectedTypes = new Set<string>();
    const selectedNeighborhoods = new Set<string>();
    let scoreMultiplier = 1.0;

    for (const rec of baseRecommendations) {
      const propertyType = rec.property.property_type;
      const neighborhood = rec.property.neighborhood || 'unknown';

      // Check if we already have this type/neighborhood
      const isDuplicate =
        selectedTypes.has(propertyType) || selectedNeighborhoods.has(neighborhood);

      if (isDuplicate && diversified.length < this.config.maxResults * 0.7) {
        // Apply penalty for duplicate types/neighborhoods
        scoreMultiplier = 1.0 - diversityFactor;
      } else {
        scoreMultiplier = 1.0;
      }

      // Apply diversity adjustment
      const adjustedRec = { ...rec };
      adjustedRec.score *= scoreMultiplier;

      diversified.push(adjustedRec);
      selectedTypes.add(propertyType);
      selectedNeighborhoods.add(neighborhood);

      if (diversified.length >= this.config.maxResults) break;
    }

    // Re-sort by adjusted score
    diversified.sort((a, b) => b.score - a.score);
    diversified.forEach((rec, idx) => {
      rec.rank = idx + 1;
    });

    return diversified;
  }

  /**
   * Gets explanation for a specific recommendation
   * Useful for showing users why a property was recommended
   *
   * @param recommendation - The recommendation to explain
   * @returns Human-readable explanation
   */
  public getExplanation(recommendation: PropertyRecommendation): string {
    const breakdown = recommendation.breakdown;
    const topReasons = [
      ...breakdown.reasoning.criteria.slice(0, 2),
      ...breakdown.reasoning.collaborative.slice(0, 2),
      ...breakdown.reasoning.amenities.slice(0, 2),
    ];

    const scores = [
      `Criteria: ${(breakdown.criteriaScore * 100).toFixed(0)}%`,
      `Similar users: ${(breakdown.collaborativeScore * 100).toFixed(0)}%`,
      `Amenities: ${(breakdown.amenitiesScore * 100).toFixed(0)}%`,
    ];

    return `
Property: ${recommendation.property.title}
Recommendation Score: ${(recommendation.score * 100).toFixed(1)}/100 (Rank #${recommendation.rank})

Why this recommendation:
${topReasons.map((reason) => `• ${reason}`).join('\n')}

Scoring Breakdown:
${scores.map((score) => `• ${score}`).join('\n')}

Budget: €${recommendation.property.price}/${recommendation.property.price_unit}
Type: ${recommendation.property.property_type}
Location: ${recommendation.property.neighborhood || recommendation.property.city}
Amenities: ${recommendation.property.amenities?.slice(0, 3).join(', ') || 'Not specified'}
    `.trim();
  }

  /**
   * Gets the configuration of this engine
   * Useful for logging and validation
   *
   * @returns Current configuration
   */
  public getConfig(): RecommendationConfig {
    return { ...this.config };
  }

  /**
   * Updates the engine configuration
   * Validates weights sum to 1
   *
   * @param newConfig - Partial configuration to update
   * @throws Error if weights don't sum to approximately 1
   */
  public updateConfig(newConfig: Partial<RecommendationConfig>): void {
    const merged = { ...this.config, ...newConfig };

    const weightSum =
      merged.criteriaWeight + merged.collaborativeWeight + merged.amenitiesWeight;

    if (Math.abs(weightSum - 1.0) > 0.01) {
      throw new Error(
        `Invalid weights: must sum to 1.0, got ${weightSum.toFixed(2)}. ` +
          `Current: criteria=${merged.criteriaWeight}, collaborative=${merged.collaborativeWeight}, amenities=${merged.amenitiesWeight}`
      );
    }

    this.config = merged;
  }
}

/**
 * Factory function to create recommendation engine
 * Provides default configuration for quick setup
 *
 * @param config - Optional configuration overrides
 * @returns Configured HybridRecommendationEngine instance
 */
export function createRecommendationEngine(
  config?: Partial<RecommendationConfig>
): HybridRecommendationEngine {
  return new HybridRecommendationEngine(config);
}
