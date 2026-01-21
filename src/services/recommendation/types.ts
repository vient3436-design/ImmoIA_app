/**
 * Type definitions for the hybrid property recommendation engine
 * Provides type safety and clear contracts for all recommendation operations
 */

export type InteractionType = 'view' | 'save' | 'contact' | 'share' | 'report';
export type PropertyType = 'studio' | 'apartment' | 'house' | 'room' | 'villa';
export type ListingType = 'rent' | 'sale' | 'colocation' | 'short_term';

/**
 * User profile with preferences for matching
 */
export interface UserProfile {
  id: string;
  city: string;
  budget_min: number;
  budget_max: number;
  preferred_property_types: PropertyType[];
  preferred_amenities: string[];
  preferred_districts: string[];
  property_type_preferences: PropertyType[];
}

/**
 * Property listing with all relevant information
 */
export interface Property {
  id: string;
  title: string;
  city: string;
  neighborhood?: string | null;
  price: number;
  price_unit: string;
  bedrooms?: number | null;
  bathrooms?: number | null;
  area?: number | null;
  is_verified?: boolean;
  property_type: PropertyType;
  listing_type: ListingType;
  amenities: string[];
  view_count: number;
  images?: string[];
}

/**
 * User-property interaction record
 */
export interface PropertyInteraction {
  user_id: string;
  property_id: string;
  interaction_type: InteractionType;
  timestamp: Date;
  weight: number;
  duration_seconds?: number;
  metadata?: Record<string, any>;
}

/**
 * Scoring breakdown for transparency
 */
export interface ScoringBreakdown {
  criteriaScore: number;
  collaborativeScore: number;
  amenitiesScore: number;
  hybridScore: number;
  reasoning: {
    criteria: string[];
    collaborative: string[];
    amenities: string[];
  };
}

/**
 * Recommendation result with full scoring details
 */
export interface PropertyRecommendation {
  property: Property;
  score: number;
  breakdown: ScoringBreakdown;
  rank: number;
}

/**
 * User similarity matrix for collaborative filtering
 */
export interface UserSimilarity {
  user_id: string;
  similar_user_id: string;
  similarity_score: number; // Jaccard similarity (0-1)
}

/**
 * Configuration for the recommendation engine
 */
export interface RecommendationConfig {
  // Weights for hybrid scoring (must sum to 1)
  criteriaWeight: number;
  collaborativeWeight: number;
  amenitiesWeight: number;

  // Scoring thresholds
  minSimilarityThreshold: number; // Minimum Jaccard similarity (0-1)
  minInteractionThreshold: number; // Minimum interactions for collaborative filtering

  // Filter settings
  maxResults: number; // Maximum recommendations to return
  freshPropertyDays: number; // Consider properties fresher if created within this many days

  // Distance calculation (for location-based filtering)
  maxDistanceKm?: number; // Optional: maximum distance from user's preferred city
}

/**
 * Aggregated user interaction summary
 */
export interface UserInteractionSummary {
  userId: string;
  totalInteractions: number;
  viewedProperties: Set<string>;
  savedProperties: Set<string>;
  contactedProperties: Set<string>;
  interactionWeights: Map<string, number>; // property_id -> total weight
}

/**
 * Default configuration for the recommendation engine
 */
export const DEFAULT_RECOMMENDATION_CONFIG: RecommendationConfig = {
  criteriaWeight: 0.4,
  collaborativeWeight: 0.35,
  amenitiesWeight: 0.25,
  minSimilarityThreshold: 0.15,
  minInteractionThreshold: 1,
  maxResults: 20,
  freshPropertyDays: 7,
  maxDistanceKm: undefined,
};

/**
 * Interaction weights for different action types
 * Higher weights indicate stronger preference signals
 */
export const INTERACTION_WEIGHTS: Record<InteractionType, number> = {
  view: 1,
  save: 3,
  contact: 5,
  share: 2,
  report: -2, // Negative weight for reported properties
};
