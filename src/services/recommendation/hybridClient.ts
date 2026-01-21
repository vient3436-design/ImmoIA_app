/**
 * Hybrid Recommendation Service - Client Integration
 * 
 * Usage:
 * import { getHybridRecommendations, getRecommendationsWithOptions } from '@/services/recommendation';
 * 
 * const recommendations = await getHybridRecommendations(userId);
 * const customRecs = await getRecommendationsWithOptions(userId, { limit: 15 });
 */

import { supabase } from "@/integrations/supabase/client";

/**
 * Type definitions for the client service
 */

export type InteractionType = "view" | "save" | "contact" | "share" | "report";
export type PropertyType = "studio" | "apartment" | "house" | "room" | "villa";

/**
 * Configuration for recommendation generation
 */
export interface RecommendationConfig {
  criteriaWeight?: number;
  collaborativeWeight?: number;
  amenitiesWeight?: number;
  contentWeight?: number;
  minSimilarityThreshold?: number;
  minInteractionThreshold?: number;
  maxResults?: number;
  excludeAlreadyInteracted?: boolean;
}

/**
 * Individual recommendation result
 */
export interface RecommendationResult {
  property_id: string;
  score: number;
  rank: number;
  breakdown: {
    criteriaScore: number;
    collaborativeScore: number;
    amenitiesScore: number;
    contentScore: number;
    hybridScore: number;
    reasoning: {
      criteria: string[];
      collaborative: string[];
      amenities: string[];
      content: string[];
    };
  };
}

/**
 * Full recommendation response
 */
export interface RecommendationResponse {
  user_id: string;
  recommendations: RecommendationResult[];
  timestamp: string;
  metadata: {
    totalPropertiesScored: number;
    similarUsersFound: number;
    configuration: RecommendationConfig;
  };
}

/**
 * Get recommendations with default configuration
 * 
 * @param userId - Target user ID
 * @returns Recommendations with default settings (35% criteria, 30% collaborative, 20% amenities, 15% content)
 * 
 * @example
 * const recommendations = await getHybridRecommendations(userId);
 * console.log(`Found ${recommendations.recommendations.length} recommendations`);
 */
export async function getHybridRecommendations(userId: string): Promise<RecommendationResponse> {
  return getRecommendationsWithOptions(userId, { limit: 20 });
}

/**
 * Get recommendations with custom configuration
 * 
 * @param userId - Target user ID
 * @param options - Custom configuration options
 * @returns Recommendations with custom settings
 * 
 * @example
 * // Emphasize collaborative filtering
 * const recommendations = await getRecommendationsWithOptions(userId, {
 *   limit: 15,
 *   config: {
 *     criteriaWeight: 0.25,
 *     collaborativeWeight: 0.50,
 *     amenitiesWeight: 0.15,
 *     contentWeight: 0.10,
 *   }
 * });
 */
export async function getRecommendationsWithOptions(
  userId: string,
  options?: {
    limit?: number;
    config?: RecommendationConfig;
  }
): Promise<RecommendationResponse> {
  try {
    if (!userId) {
      throw new Error("User ID is required");
    }

    const { data, error } = await supabase.functions.invoke(
      "hybrid-property-recommendation",
      {
        body: {
          user_id: userId,
          limit: options?.limit || 20,
          config: options?.config,
        },
      }
    );

    if (error) {
      throw new Error(`Recommendation service error: ${error.message}`);
    }

    if (!data) {
      throw new Error("No data returned from recommendation service");
    }

    return data as RecommendationResponse;
  } catch (error) {
    console.error("Error getting recommendations:", error);
    throw error;
  }
}

/**
 * Get recommendations focused on collaborative filtering
 * Useful for discovering novel properties from similar users
 * 
 * @param userId - Target user ID
 * @param limit - Number of recommendations (default: 20)
 * @returns Recommendations with high collaborative weight (50%)
 * 
 * @example
 * const novelRecs = await getCollaborativeRecommendations(userId);
 */
export async function getCollaborativeRecommendations(
  userId: string,
  limit: number = 20
): Promise<RecommendationResponse> {
  return getRecommendationsWithOptions(userId, {
    limit,
    config: {
      criteriaWeight: 0.20,
      collaborativeWeight: 0.50, // High weight
      amenitiesWeight: 0.15,
      contentWeight: 0.15,
    },
  });
}

/**
 * Get recommendations focused on user preferences
 * Useful for strict preference matching
 * 
 * @param userId - Target user ID
 * @param limit - Number of recommendations (default: 20)
 * @returns Recommendations with high criteria weight (50%)
 * 
 * @example
 * const preferenceRecs = await getCriteriaBasedRecommendations(userId);
 */
export async function getCriteriaBasedRecommendations(
  userId: string,
  limit: number = 20
): Promise<RecommendationResponse> {
  return getRecommendationsWithOptions(userId, {
    limit,
    config: {
      criteriaWeight: 0.50, // High weight
      collaborativeWeight: 0.20,
      amenitiesWeight: 0.20,
      contentWeight: 0.10,
    },
  });
}

/**
 * Get recommendations focused on amenities matching
 * Useful for amenity-conscious users
 * 
 * @param userId - Target user ID
 * @param limit - Number of recommendations (default: 20)
 * @returns Recommendations with high amenities weight (40%)
 * 
 * @example
 * const amenityRecs = await getAmenitiesBasedRecommendations(userId);
 */
export async function getAmenitiesBasedRecommendations(
  userId: string,
  limit: number = 20
): Promise<RecommendationResponse> {
  return getRecommendationsWithOptions(userId, {
    limit,
    config: {
      criteriaWeight: 0.30,
      collaborativeWeight: 0.15,
      amenitiesWeight: 0.40, // High weight
      contentWeight: 0.15,
    },
  });
}

/**
 * Get recommendations focused on similar properties
 * Useful for refining searches based on viewed properties
 * 
 * @param userId - Target user ID
 * @param limit - Number of recommendations (default: 20)
 * @returns Recommendations with high content weight (40%)
 * 
 * @example
 * const similarRecs = await getContentBasedRecommendations(userId);
 */
export async function getContentBasedRecommendations(
  userId: string,
  limit: number = 20
): Promise<RecommendationResponse> {
  return getRecommendationsWithOptions(userId, {
    limit,
    config: {
      criteriaWeight: 0.30,
      collaborativeWeight: 0.15,
      amenitiesWeight: 0.15,
      contentWeight: 0.40, // High weight
    },
  });
}

/**
 * Extract property IDs from recommendations
 * 
 * @param recommendations - Recommendation response
 * @returns Array of property IDs
 * 
 * @example
 * const response = await getHybridRecommendations(userId);
 * const propertyIds = extractPropertyIds(response);
 */
export function extractPropertyIds(recommendations: RecommendationResponse): string[] {
  return recommendations.recommendations.map((rec) => rec.property_id);
}

/**
 * Filter recommendations by minimum score
 * 
 * @param recommendations - Recommendation response
 * @param minScore - Minimum score threshold (0-1)
 * @returns Filtered recommendations
 * 
 * @example
 * const response = await getHybridRecommendations(userId);
 * const highQuality = filterByScore(response, 0.7);
 */
export function filterByScore(
  recommendations: RecommendationResponse,
  minScore: number
): RecommendationResponse {
  return {
    ...recommendations,
    recommendations: recommendations.recommendations.filter((rec) => rec.score >= minScore),
  };
}

/**
 * Get reasoning explanation for a recommendation
 * 
 * @param recommendation - Individual recommendation result
 * @returns Human-readable explanation of the score
 * 
 * @example
 * const response = await getHybridRecommendations(userId);
 * const explanation = getRecommendationExplanation(response.recommendations[0]);
 * console.log(explanation);
 */
export function getRecommendationExplanation(recommendation: RecommendationResult): string {
  const { breakdown } = recommendation;
  const parts: string[] = [];

  if (breakdown.reasoning.criteria.length > 0) {
    parts.push(`Criteria: ${breakdown.reasoning.criteria.join("; ")}`);
  }

  if (breakdown.reasoning.collaborative.length > 0) {
    parts.push(`Collaborative: ${breakdown.reasoning.collaborative.join("; ")}`);
  }

  if (breakdown.reasoning.amenities.length > 0) {
    parts.push(`Amenities: ${breakdown.reasoning.amenities.join("; ")}`);
  }

  if (breakdown.reasoning.content.length > 0) {
    parts.push(`Similar Properties: ${breakdown.reasoning.content.join("; ")}`);
  }

  return parts.join("\n\n");
}

/**
 * Format score as percentage
 * 
 * @param score - Score value (0-1)
 * @returns Formatted percentage string
 */
export function formatScore(score: number): string {
  return `${(score * 100).toFixed(0)}%`;
}

/**
 * Get score interpretation
 * 
 * @param score - Score value (0-1)
 * @returns Human-readable interpretation
 */
export function getScoreInterpretation(score: number): string {
  if (score >= 0.9) return "Excellent match";
  if (score >= 0.75) return "Very good match";
  if (score >= 0.6) return "Good match";
  if (score >= 0.45) return "Moderate match";
  if (score >= 0.3) return "Fair match";
  return "Poor match";
}

/**
 * Group recommendations by score band
 * 
 * @param recommendations - Recommendation response
 * @returns Grouped recommendations
 */
export function groupByScoreBand(
  recommendations: RecommendationResponse
): Record<string, RecommendationResult[]> {
  const groups: Record<string, RecommendationResult[]> = {
    excellent: [],
    veryGood: [],
    good: [],
    moderate: [],
    fair: [],
    poor: [],
  };

  recommendations.recommendations.forEach((rec) => {
    if (rec.score >= 0.9) groups.excellent.push(rec);
    else if (rec.score >= 0.75) groups.veryGood.push(rec);
    else if (rec.score >= 0.6) groups.good.push(rec);
    else if (rec.score >= 0.45) groups.moderate.push(rec);
    else if (rec.score >= 0.3) groups.fair.push(rec);
    else groups.poor.push(rec);
  });

  return groups;
}

/**
 * Record user interaction for future recommendations
 * 
 * @param userId - User ID
 * @param propertyId - Property ID
 * @param interactionType - Type of interaction
 * @returns Success status
 * 
 * @example
 * await recordInteraction(userId, propertyId, 'view');
 * await recordInteraction(userId, propertyId, 'save');
 * await recordInteraction(userId, propertyId, 'contact');
 */
export async function recordInteraction(
  userId: string,
  propertyId: string,
  interactionType: InteractionType
): Promise<boolean> {
  try {
    const { error } = await supabase.from("user_property_interactions").insert({
      user_id: userId,
      property_id: propertyId,
      interaction_type: interactionType,
      weight: getInteractionWeight(interactionType),
      timestamp: new Date().toISOString(),
    });

    if (error) {
      console.error("Error recording interaction:", error);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Unexpected error recording interaction:", error);
    return false;
  }
}

/**
 * Get weight for interaction type
 */
function getInteractionWeight(interactionType: InteractionType): number {
  const weights: Record<InteractionType, number> = {
    view: 1,
    save: 3,
    contact: 5,
    share: 2,
    report: -2,
  };

  return weights[interactionType] || 1;
}

/**
 * Clear user's interaction cache (forces fresh recommendation generation)
 * Note: Actual caching should be implemented at application level
 * 
 * @param userId - User ID
 */
export function invalidateRecommendationCache(userId: string): void {
  // Implementation depends on your caching strategy
  // Example: localStorage, Redis, SWR, React Query, etc.
  console.log(`Recommendation cache invalidated for user ${userId}`);
}

export default {
  getHybridRecommendations,
  getRecommendationsWithOptions,
  getCollaborativeRecommendations,
  getCriteriaBasedRecommendations,
  getAmenitiesBasedRecommendations,
  getContentBasedRecommendations,
  extractPropertyIds,
  filterByScore,
  getRecommendationExplanation,
  formatScore,
  getScoreInterpretation,
  groupByScoreBand,
  recordInteraction,
  invalidateRecommendationCache,
};
