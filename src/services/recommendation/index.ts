/**
 * Recommendation Engine - Public API
 * Central export point for all recommendation engine functionality
 * 
 * Usage:
 * import { getRecommendationService, PropertyRecommendation } from '@/services/recommendation';
 * 
 * const service = getRecommendationService();
 * const recommendations = await service.getRecommendations(userId);
 */

// Type exports
export type {
  InteractionType,
  PropertyType,
  ListingType,
  UserProfile,
  Property,
  PropertyInteraction,
  ScoringBreakdown,
  PropertyRecommendation,
  UserSimilarity,
  RecommendationConfig,
  UserInteractionSummary,
} from './types';

export { DEFAULT_RECOMMENDATION_CONFIG, INTERACTION_WEIGHTS } from './types';

// Engine exports
export { HybridRecommendationEngine, createRecommendationEngine } from './engine';

// Service exports (primary API)
export {
  RecommendationService,
  getRecommendationService,
  initializeRecommendationService,
} from './service';

// Scoring module exports (for advanced usage)
export { calculateCriteriaScore, calculateFeatureScore } from './criteriaScoring';

export {
  calculateAmenitiesScore,
  calculateAmenityCategoryScore,
  calculatePreferredAmenityCategoryScore,
  generateAmenityMatchReport,
  COMMON_AMENITIES,
} from './amenitiesScoring';

export {
  buildUserInteractionSummary,
  calculateJaccardSimilarity,
  calculateWeightedJaccardSimilarity,
  findSimilarUsers,
  calculateCollaborativeScore,
  getCandidatePropertiesFromSimilarUsers,
} from './collaborativeFiltering';

// Data access exports (for database operations)
export {
  getUserProfile,
  getProperties,
  getUserInteractions,
  getAllUsersInteractions,
  recordInteraction,
  updateUserProfile,
  getUserInteractionStats,
  getUserSavedProperties,
  recordBatchInteractions,
} from './dataAccess';
