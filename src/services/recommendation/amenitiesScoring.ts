/**
 * Amenities/Commodities Scoring Module
 * Implements feature-based matching for property amenities and commodities
 * Scores properties based on the presence of amenities the user prefers
 */

import { UserProfile, Property } from './types';

/**
 * Common property amenities for standardization
 * Used to normalize different naming conventions
 */
export const COMMON_AMENITIES = {
  INTERIOR: ['furnished', 'kitchen', 'air_conditioning', 'heating', 'dishwasher', 'washer', 'dryer'],
  SECURITY: ['alarm_system', 'secure_entry', 'cameras', 'safe'],
  ACCESSIBILITY: ['wheelchair_accessible', 'elevator', 'ramp', 'parking', 'garage'],
  OUTDOOR: ['garden', 'balcony', 'patio', 'terrace', 'pool', 'outdoor_space'],
  CONVENIENCE: ['wifi', 'laundry', 'storage', 'mail_room'],
  SERVICES: ['doorman', 'concierge', 'cleaning', 'maintenance'],
};

/**
 * Calculates amenity match score between a property and user preferences
 * Uses Jaccard similarity with normalization for better matching
 *
 * @param property - The property with amenities
 * @param userProfile - The user profile with preferred amenities
 * @returns Score between 0-1 and reasoning
 */
export function calculateAmenitiesScore(
  property: Property,
  userProfile: UserProfile
): { score: number; reasoning: string[] } {
  const reasoning: string[] = [];

  // If user has no amenity preferences, return neutral score
  if (!userProfile.preferred_amenities || userProfile.preferred_amenities.length === 0) {
    reasoning.push('No specific amenity preferences set');
    return { score: 0.5, reasoning };
  }

  // If property has no amenities listed, lower score
  if (!property.amenities || property.amenities.length === 0) {
    reasoning.push('⚠ No amenities listed for property');
    return { score: 0.3, reasoning };
  }

  // Normalize amenity names for comparison
  const normalizedUserAmenities = normalizeAmenities(userProfile.preferred_amenities);
  const normalizedPropertyAmenities = normalizeAmenities(property.amenities);

  // Calculate Jaccard similarity
  const { score, matchedAmenities, missingAmenities } = calculateJaccardAmenitySimilarity(
    normalizedUserAmenities,
    normalizedPropertyAmenities
  );

  // Add reasoning
  if (matchedAmenities.length > 0) {
    reasoning.push(`✓ Matched amenities: ${matchedAmenities.slice(0, 3).join(', ')}`);
    if (matchedAmenities.length > 3) {
      reasoning.push(`  ... and ${matchedAmenities.length - 3} more`);
    }
  }

  if (missingAmenities.length > 0 && missingAmenities.length <= 2) {
    reasoning.push(`⚠ Missing: ${missingAmenities.join(', ')}`);
  } else if (missingAmenities.length > 2) {
    reasoning.push(`⚠ Missing ${missingAmenities.length} preferred amenities`);
  }

  // Add extra amenities bonus
  const extraAmenities = normalizedPropertyAmenities.filter(
    (a) => !normalizedUserAmenities.includes(a)
  );
  if (extraAmenities.length > 0) {
    reasoning.push(`✓ Bonus amenities: ${extraAmenities.slice(0, 2).join(', ')}`);
  }

  return { score: Math.min(Math.max(score, 0), 1.0), reasoning };
}

/**
 * Calculates Jaccard similarity between two amenity sets
 * Jaccard = |intersection| / |union|
 *
 * @param userAmenities - Set of amenities user wants
 * @param propertyAmenities - Set of amenities property has
 * @returns Score and matched/missing amenities
 */
function calculateJaccardAmenitySimilarity(
  userAmenities: string[],
  propertyAmenities: string[]
): {
  score: number;
  matchedAmenities: string[];
  missingAmenities: string[];
} {
  const userSet = new Set(userAmenities.map((a) => a.toLowerCase()));
  const propertySet = new Set(propertyAmenities.map((a) => a.toLowerCase()));

  // Find matched amenities
  const matched: string[] = [];
  userSet.forEach((amenity) => {
    if (propertySet.has(amenity)) {
      matched.push(amenity);
    }
  });

  // Find missing amenities
  const missing: string[] = [];
  userSet.forEach((amenity) => {
    if (!propertySet.has(amenity)) {
      missing.push(amenity);
    }
  });

  // Calculate Jaccard similarity
  const union = new Set([...userSet, ...propertySet]);
  const intersection = matched.length;
  const score = union.size > 0 ? intersection / union.size : 0;

  return {
    score,
    matchedAmenities: matched,
    missingAmenities: missing,
  };
}

/**
 * Normalizes amenity names for better matching
 * Handles different naming conventions and variations
 *
 * @param amenities - List of amenity names to normalize
 * @returns Normalized amenity list
 */
function normalizeAmenities(amenities: string[]): string[] {
  return amenities.map((amenity) => {
    const normalized = amenity
      .toLowerCase()
      .trim()
      .replace(/[_\s-]+/g, '_') // Standardize separators
      .replace(/[^\w_]/g, ''); // Remove special characters

    // Common substitutions for semantic matching
    const substitutions: Record<string, string> = {
      ac: 'air_conditioning',
      aircon: 'air_conditioning',
      conditioning: 'air_conditioning',
      wifi: 'wifi',
      internet: 'wifi',
      broadband: 'wifi',
      entry: 'secure_entry',
      security: 'alarm_system',
      lawn: 'garden',
      porch: 'patio',
      deck: 'terrace',
      vehicle: 'parking',
      lot: 'parking',
      rv: 'parking',
      carport: 'parking',
      gym: 'fitness',
      fitness_center: 'fitness',
      spa: 'pool',
      bbq: 'outdoor_space',
      grill: 'outdoor_space',
      courtyard: 'outdoor_space',
      entry_system: 'secure_entry',
    };

    return substitutions[normalized] || normalized;
  });
}

/**
 * Scores amenity categories (interior, security, outdoor, etc.)
 * Useful for grouped amenity preferences
 *
 * @param property - The property
 * @param userProfile - The user profile
 * @returns Score breakdown by category
 */
export function calculateAmenityCategoryScore(
  property: Property,
  userProfile: UserProfile
): {
  categoryScores: Record<string, number>;
  overallScore: number;
} {
  const categoryScores: Record<string, number> = {};

  if (!property.amenities || property.amenities.length === 0) {
    return { categoryScores, overallScore: 0 };
  }

  const normalizedPropertyAmenities = normalizeAmenities(property.amenities);

  // Score each category
  Object.entries(COMMON_AMENITIES).forEach(([category, amenities]) => {
    const matchedCount = normalizedPropertyAmenities.filter((a) =>
      amenities.some((catAmenity) => a.includes(catAmenity.toLowerCase()))
    ).length;

    categoryScores[category] = amenities.length > 0 ? matchedCount / amenities.length : 0;
  });

  // Calculate overall score as average
  const scores = Object.values(categoryScores);
  const overallScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

  return { categoryScores, overallScore };
}

/**
 * Calculates a proximity score based on amenity type preferences
 * Useful when user prefers certain categories of amenities
 *
 * @param property - The property
 * @param preferredCategories - Categories user prefers (e.g., ['SECURITY', 'OUTDOOR'])
 * @returns Score between 0-1
 */
export function calculatePreferredAmenityCategoryScore(
  property: Property,
  preferredCategories: string[]
): number {
  if (!preferredCategories || preferredCategories.length === 0) return 0.5;
  if (!property.amenities || property.amenities.length === 0) return 0;

  const normalizedPropertyAmenities = normalizeAmenities(property.amenities);
  let matchedCategories = 0;

  preferredCategories.forEach((categoryName) => {
    const categoryAmenities = COMMON_AMENITIES[categoryName as keyof typeof COMMON_AMENITIES] || [];
    const hasCategory = normalizedPropertyAmenities.some((a) =>
      categoryAmenities.some((catAmenity) => a.includes(catAmenity.toLowerCase()))
    );
    if (hasCategory) matchedCategories++;
  });

  return matchedCategories / preferredCategories.length;
}

/**
 * Calculates a detailed amenity match report
 * Useful for explaining recommendations to users
 *
 * @param property - The property
 * @param userProfile - The user profile
 * @returns Detailed report with matches and suggestions
 */
export function generateAmenityMatchReport(
  property: Property,
  userProfile: UserProfile
): {
  matchPercentage: number;
  matchedAmenities: string[];
  missingAmenities: string[];
  extraAmenities: string[];
  categoryBreakdown: Record<string, number>;
} {
  const userAmenities = normalizeAmenities(userProfile.preferred_amenities || []);
  const propertyAmenities = normalizeAmenities(property.amenities || []);

  const matched = userAmenities.filter((a) => propertyAmenities.includes(a));
  const missing = userAmenities.filter((a) => !propertyAmenities.includes(a));
  const extra = propertyAmenities.filter((a) => !userAmenities.includes(a));

  const { categoryScores } = calculateAmenityCategoryScore(property, userProfile);

  const matchPercentage = userAmenities.length > 0 ? (matched.length / userAmenities.length) * 100 : 0;

  return {
    matchPercentage,
    matchedAmenities: matched,
    missingAmenities: missing,
    extraAmenities: extra,
    categoryBreakdown: categoryScores,
  };
}
