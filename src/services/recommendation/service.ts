/**
 * Recommendation Service API
 * High-level interface for integrating the recommendation engine into the application
 * Handles orchestration, error handling, and caching
 */

import {
  UserProfile,
  Property,
  PropertyRecommendation,
  RecommendationConfig,
  PropertyInteraction,
  InteractionType,
} from './types';
import { HybridRecommendationEngine, createRecommendationEngine } from './engine';
import * as dataAccess from './dataAccess';

/**
 * Recommendation service class
 * Provides easy-to-use methods for getting recommendations
 */
interface CachedRecommendation {
  recommendations: PropertyRecommendation[];
  timestamp: number;
}

export class RecommendationService {
  private engine: HybridRecommendationEngine;
  private cache: Map<string, CachedRecommendation> = new Map();
  private cacheValidityMs: number = 24 * 60 * 60 * 1000; // 24 hours

  constructor(config?: Partial<RecommendationConfig>) {
    this.engine = createRecommendationEngine(config);
  }

  /**
   * Gets recommendations for a user
   * Handles all orchestration: fetching data, running engine, caching
   *
   * @param userId - User ID to get recommendations for
   * @param useCache - Whether to use cached results if available
   * @returns Array of recommendations
   */
  async getRecommendations(userId: string, useCache: boolean = true): Promise<PropertyRecommendation[]> {
    // Check cache first
    if (useCache) {
      const cached = this.cache.get(userId);
      if (cached && Date.now() - cached.timestamp < this.cacheValidityMs) {
        console.log(`Cache hit for user ${userId}`);
        return cached.recommendations;
      }
    }

    try {
      // Fetch all required data
      const [userProfile, properties, userInteractions, allUsersInteractions] = await Promise.all([
        dataAccess.getUserProfile(userId),
        dataAccess.getProperties(),
        dataAccess.getUserInteractions(userId),
        dataAccess.getAllUsersInteractions(),
      ]);

      if (!userProfile) {
        throw new Error(`User profile not found for user ${userId}`);
      }

      // Filter properties by user's city to reduce computation
      const cityProperties = properties.filter(
        (p) => p.city.toLowerCase() === userProfile.city.toLowerCase()
      );

      if (cityProperties.length === 0) {
        console.warn(`No properties found in user's city: ${userProfile.city}`);
        return [];
      }

      // Get recommendations from engine
      const recommendations = await this.engine.getRecommendations(
        userId,
        userProfile,
        cityProperties,
        userInteractions,
        allUsersInteractions
      );

      // Cache results
      this.cache.set(userId, {
        recommendations,
        timestamp: Date.now(),
      });

      return recommendations;
    } catch (error) {
      console.error(`Error getting recommendations for user ${userId}:`, error);
      return [];
    }
  }

  /**
   * Gets diverse recommendations (prioritizes variety)
   *
   * @param userId - User ID
   * @param diversityFactor - How much to prioritize diversity (0-1)
   * @returns Diverse recommendations
   */
  async getRecommendationsWithDiversity(
    userId: string,
    diversityFactor: number = 0.2
  ): Promise<PropertyRecommendation[]> {
    try {
      const [userProfile, properties, userInteractions, allUsersInteractions] = await Promise.all([
        dataAccess.getUserProfile(userId),
        dataAccess.getProperties(),
        dataAccess.getUserInteractions(userId),
        dataAccess.getAllUsersInteractions(),
      ]);

      if (!userProfile) {
        throw new Error(`User profile not found for user ${userId}`);
      }

      const cityProperties = properties.filter(
        (p) => p.city.toLowerCase() === userProfile.city.toLowerCase()
      );

      return await this.engine.getRecommendationsWithDiversity(
        userId,
        userProfile,
        cityProperties,
        userInteractions,
        allUsersInteractions,
        diversityFactor
      );
    } catch (error) {
      console.error(`Error getting diverse recommendations for user ${userId}:`, error);
      return [];
    }
  }

  /**
   * Gets recommendations and explanations
   * Useful for showing users why properties were recommended
   *
   * @param userId - User ID
   * @param limit - Number of explanations to include
   * @returns Recommendations with explanations
   */
  async getRecommendationsWithExplanations(
    userId: string,
    limit: number = 5
  ): Promise<Array<{ recommendation: PropertyRecommendation; explanation: string }>> {
    const recommendations = await this.getRecommendations(userId);
    return recommendations.slice(0, limit).map((rec) => ({
      recommendation: rec,
      explanation: this.engine.getExplanation(rec),
    }));
  }

  /**
   * Records a user interaction
   * Updates recommendations cache after recording
   *
   * @param userId - User ID
   * @param propertyId - Property ID
   * @param type - Interaction type
   * @returns Success status
   */
  async recordInteraction(
    userId: string,
    propertyId: string,
    type: InteractionType
  ): Promise<boolean> {
    try {
      const success = await dataAccess.recordInteraction(userId, propertyId, type);

      if (success) {
        // Invalidate cache for this user
        this.cache.delete(userId);
      }

      return success;
    } catch (error) {
      console.error(`Error recording interaction for user ${userId}:`, error);
      return false;
    }
  }

  /**
   * Gets interaction statistics for a user
   *
   * @param userId - User ID
   * @returns Interaction stats
   */
  async getUserStats(userId: string): Promise<{
    totalInteractions: number;
    viewCount: number;
    saveCount: number;
    contactCount: number;
  }> {
    return await dataAccess.getUserInteractionStats(userId);
  }

  /**
   * Gets user's saved properties
   *
   * @param userId - User ID
   * @returns Array of saved property IDs
   */
  async getSavedProperties(userId: string): Promise<string[]> {
    return await dataAccess.getUserSavedProperties(userId);
  }

  /**
   * Updates engine configuration
   * Allows dynamic adjustment of recommendation weights
   *
   * @param config - New configuration
   */
  updateConfig(config: Partial<RecommendationConfig>): void {
    this.engine.updateConfig(config);
    // Invalidate all caches when config changes
    this.cache.clear();
  }

  /**
   * Clears recommendation cache for a user
   * Useful after profile updates
   *
   * @param userId - User ID (or undefined to clear all)
   */
  clearCache(userId?: string): void {
    if (userId) {
      this.cache.delete(userId);
    } else {
      this.cache.clear();
    }
  }

  /**
   * Gets engine statistics and info
   *
   * @returns Engine info
   */
  getEngineInfo(): {
    cacheSize: number;
    config: RecommendationConfig;
  } {
    return {
      cacheSize: this.cache.size,
      config: this.engine.getConfig(),
    };
  }

  /**
   * Refreshes all recommendations (clears cache and recomputes)
   * Should be used sparingly as it's computationally expensive
   *
   * @param userIds - User IDs to refresh (or undefined to refresh all cached users)
   */
  async refreshRecommendations(userIds?: string[]): Promise<void> {
    if (userIds) {
      for (const userId of userIds) {
        this.cache.delete(userId);
        // Schedule recommendations generation for next access
      }
    } else {
      this.cache.clear();
    }
  }
}

/**
 * Global singleton instance
 * Use this in your application to avoid creating multiple instances
 */
let globalService: RecommendationService | null = null;

/**
 * Gets the global recommendation service instance
 *
 * @param config - Optional config for first initialization
 * @returns Singleton RecommendationService instance
 */
export function getRecommendationService(
  config?: Partial<RecommendationConfig>
): RecommendationService {
  if (!globalService) {
    globalService = new RecommendationService(config);
  }
  return globalService;
}

/**
 * Initializes the global recommendation service with custom config
 *
 * @param config - Configuration for the service
 * @returns Initialized service instance
 */
export function initializeRecommendationService(
  config: Partial<RecommendationConfig>
): RecommendationService {
  globalService = new RecommendationService(config);
  return globalService;
}
