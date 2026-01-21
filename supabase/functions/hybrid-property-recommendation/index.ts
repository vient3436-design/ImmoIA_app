/**
 * Hybrid Property Recommendation Engine - Supabase Edge Function
 * 
 * 100% Autonomous, deterministic recommendation system combining:
 * - Preference-based filtering (user's explicit preferences)
 * - Collaborative filtering (similar users)
 * - Content-based filtering (similar properties)
 * 
 * ✅ NO AI/LLM APIs, NO embeddings, NO external APIs
 * ✅ Pure classical recommendation algorithms
 * ✅ Deterministic and fully explainable
 * 
 * Deployment: Supabase Edge Function (Deno Runtime)
 */

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.0";

// ============= TYPE DEFINITIONS =============

type InteractionType = "view" | "save" | "contact" | "share" | "report";
type PropertyType = "studio" | "apartment" | "house" | "room" | "villa";
type ListingType = "rent" | "sale" | "colocation" | "short_term";

interface UserProfile {
  id: string;
  city: string;
  budget_min: number;
  budget_max: number;
  preferred_property_types: PropertyType[];
  preferred_amenities: string[];
  preferred_districts: string[];
  property_type_preferences: PropertyType[];
}

interface Property {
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
  created_at?: string;
}

interface PropertyInteraction {
  user_id: string;
  property_id: string;
  interaction_type: InteractionType;
  timestamp: string;
  weight: number;
  duration_seconds?: number;
}

interface ScoringBreakdown {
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
}

interface RecommendationResult {
  property_id: string;
  score: number;
  breakdown: ScoringBreakdown;
  rank: number;
}

interface RecommendationResponse {
  user_id: string;
  recommendations: RecommendationResult[];
  timestamp: string;
  metadata: {
    totalPropertiesScored: number;
    similarUsersFound: number;
    configuration: RecommendationConfig;
  };
}

interface RecommendationConfig {
  criteriaWeight: number;
  collaborativeWeight: number;
  amenitiesWeight: number;
  contentWeight: number;
  minSimilarityThreshold: number;
  minInteractionThreshold: number;
  maxResults: number;
  excludeAlreadyInteracted: boolean;
}

interface UserInteractionSummary {
  userId: string;
  totalInteractions: number;
  viewedProperties: Set<string>;
  savedProperties: Set<string>;
  contactedProperties: Set<string>;
  interactionWeights: Map<string, number>;
}

interface UserSimilarity {
  similar_user_id: string;
  similarity_score: number;
}

// ============= CONSTANTS =============

const INTERACTION_WEIGHTS: Record<InteractionType, number> = {
  view: 1,
  save: 3,
  contact: 5,
  share: 2,
  report: -2,
};

const DEFAULT_CONFIG: RecommendationConfig = {
  criteriaWeight: 0.35,
  collaborativeWeight: 0.30,
  amenitiesWeight: 0.20,
  contentWeight: 0.15,
  minSimilarityThreshold: 0.15,
  minInteractionThreshold: 2,
  maxResults: 20,
  excludeAlreadyInteracted: true,
};

const COMMON_AMENITIES = {
  INTERIOR: ["furnished", "kitchen", "air_conditioning", "heating", "dishwasher", "washer", "dryer"],
  SECURITY: ["alarm_system", "secure_entry", "cameras", "safe"],
  ACCESSIBILITY: ["wheelchair_accessible", "elevator", "ramp", "parking", "garage"],
  OUTDOOR: ["garden", "balcony", "patio", "terrace", "pool", "outdoor_space"],
  CONVENIENCE: ["wifi", "laundry", "storage", "mail_room"],
  SERVICES: ["doorman", "concierge", "cleaning", "maintenance"],
};

// ============= UTILITY FUNCTIONS =============

/**
 * Normalize amenity names for comparison
 */
function normalizeAmenities(amenities: string[]): string[] {
  return amenities
    .map((a) => a.toLowerCase().trim().replace(/\s+/g, "_"))
    .filter((a) => a.length > 0);
}

/**
 * Calculate Jaccard similarity between two sets
 * Formula: |intersection| / |union|
 */
function calculateJaccardSimilarity(set1: Set<string>, set2: Set<string>): number {
  const intersection = new Set([...set1].filter((x) => set2.has(x)));
  const union = new Set([...set1, ...set2]);

  if (union.size === 0) return 0;
  return intersection.size / union.size;
}

/**
 * Calculate weighted Jaccard similarity for interactions
 */
function calculateWeightedJaccardSimilarity(
  summary1: UserInteractionSummary,
  summary2: UserInteractionSummary
): number {
  const allProperties = new Set([
    ...summary1.interactionWeights.keys(),
    ...summary2.interactionWeights.keys(),
  ]);

  if (allProperties.size === 0) return 0;

  let weightedIntersection = 0;
  let weightedUnion = 0;

  allProperties.forEach((propId) => {
    const weight1 = summary1.interactionWeights.get(propId) || 0;
    const weight2 = summary2.interactionWeights.get(propId) || 0;

    const intersectionWeight = Math.min(weight1, weight2);
    const unionWeight = Math.max(weight1, weight2);

    weightedIntersection += intersectionWeight;
    weightedUnion += unionWeight;
  });

  return weightedUnion === 0 ? 0 : weightedIntersection / weightedUnion;
}

/**
 * Build user interaction summary from interactions
 */
function buildUserInteractionSummary(
  userId: string,
  interactions: PropertyInteraction[]
): UserInteractionSummary {
  const summary: UserInteractionSummary = {
    userId,
    totalInteractions: interactions.length,
    viewedProperties: new Set(),
    savedProperties: new Set(),
    contactedProperties: new Set(),
    interactionWeights: new Map(),
  };

  interactions.forEach((interaction) => {
    switch (interaction.interaction_type) {
      case "view":
        summary.viewedProperties.add(interaction.property_id);
        break;
      case "save":
        summary.savedProperties.add(interaction.property_id);
        break;
      case "contact":
        summary.contactedProperties.add(interaction.property_id);
        break;
    }

    const currentWeight = summary.interactionWeights.get(interaction.property_id) || 0;
    const weight = INTERACTION_WEIGHTS[interaction.interaction_type] || 1;
    summary.interactionWeights.set(interaction.property_id, currentWeight + weight);
  });

  return summary;
}

/**
 * Find similar users based on interaction patterns
 */
function findSimilarUsers(
  userId: string,
  userSummaries: Map<string, UserInteractionSummary>,
  threshold: number
): UserSimilarity[] {
  const targetSummary = userSummaries.get(userId);
  if (!targetSummary) return [];

  const similarities: UserSimilarity[] = [];

  userSummaries.forEach((otherSummary, otherUserId) => {
    if (otherUserId === userId) return;

    const similarity = calculateWeightedJaccardSimilarity(targetSummary, otherSummary);

    if (similarity >= threshold) {
      similarities.push({
        similar_user_id: otherUserId,
        similarity_score: similarity,
      });
    }
  });

  // Sort by similarity score descending
  return similarities.sort((a, b) => b.similarity_score - a.similarity_score);
}

/**
 * Get candidate properties from similar users
 */
function getCandidatePropertiesFromSimilarUsers(
  similarUserSummaries: UserInteractionSummary[],
  targetUserSummary: UserInteractionSummary
): Set<string> {
  const candidates = new Set<string>();

  similarUserSummaries.forEach((summary) => {
    summary.interactionWeights.forEach((weight, propId) => {
      // Only add if target user hasn't interacted with it
      if (!targetUserSummary.interactionWeights.has(propId)) {
        candidates.add(propId);
      }
    });
  });

  return candidates;
}

// ============= SCORING FUNCTIONS =============

/**
 * Calculate location match score
 */
function calculateLocationScore(
  property: Property,
  userProfile: UserProfile
): { score: number; reasoning: string[] } {
  const reasoning: string[] = [];
  let score = 0;

  if (property.city.toLowerCase() === userProfile.city.toLowerCase()) {
    score += 0.5;
    reasoning.push(`✓ City match: ${property.city}`);
  } else {
    reasoning.push(`✗ City mismatch: ${property.city} vs ${userProfile.city}`);
    return { score: 0.1, reasoning };
  }

  if (
    userProfile.preferred_districts &&
    userProfile.preferred_districts.length > 0 &&
    property.neighborhood
  ) {
    const isInPreferredDistrict = userProfile.preferred_districts.some(
      (district) =>
        property.neighborhood?.toLowerCase().includes(district.toLowerCase()) ||
        district.toLowerCase().includes(property.neighborhood.toLowerCase())
    );

    if (isInPreferredDistrict) {
      score += 0.5;
      reasoning.push(`✓ Preferred district: ${property.neighborhood}`);
    } else {
      score += 0.2;
      reasoning.push(`~ Different district: ${property.neighborhood}`);
    }
  } else if (property.neighborhood) {
    score += 0.3;
    reasoning.push(`✓ Area: ${property.neighborhood}`);
  }

  return { score: Math.min(score, 1.0), reasoning };
}

/**
 * Calculate budget match score using Gaussian distribution
 */
function calculateBudgetScore(
  property: Property,
  userProfile: UserProfile
): { score: number; reasoning: string[] } {
  const reasoning: string[] = [];

  const budgetMin = userProfile.budget_min;
  const budgetMax = userProfile.budget_max;
  const budgetMid = (budgetMin + budgetMax) / 2;
  const budgetRange = Math.max(budgetMax - budgetMin, 1);

  // Gaussian score: exp(-(deviation²) / (range²))
  const deviation = Math.abs(property.price - budgetMid);
  const score = Math.exp(-((deviation * deviation) / (budgetRange * budgetRange)));

  const percentDiff = ((property.price - budgetMid) / budgetMid) * 100;

  if (score > 0.8) {
    reasoning.push(`✓ Excellent budget match: ${property.price} (target: ${budgetMid.toFixed(0)})`);
  } else if (score > 0.5) {
    reasoning.push(`✓ Good budget match: ${property.price} (within range)`);
  } else if (score > 0.2) {
    reasoning.push(`~ Price slightly outside range: ${percentDiff.toFixed(0)}% ${percentDiff > 0 ? "higher" : "lower"}`);
  } else {
    reasoning.push(`✗ Price far outside range: ${percentDiff.toFixed(0)}%`);
  }

  return { score: Math.max(Math.min(score, 1.0), 0.1), reasoning };
}

/**
 * Calculate property type match score
 */
function calculatePropertyTypeScore(
  property: Property,
  userProfile: UserProfile
): { score: number; reasoning: string[] } {
  const reasoning: string[] = [];

  const preferredTypes = userProfile.preferred_property_types || userProfile.property_type_preferences || [];

  if (preferredTypes.length === 0) {
    reasoning.push("~ No property type preference specified");
    return { score: 0.6, reasoning };
  }

  if (preferredTypes.includes(property.property_type)) {
    reasoning.push(`✓ Preferred type: ${property.property_type}`);
    return { score: 1.0, reasoning };
  }

  reasoning.push(`✗ Not preferred type: ${property.property_type}`);
  return { score: 0.3, reasoning };
}

/**
 * Calculate criteria-based score
 */
function calculateCriteriaScore(
  property: Property,
  userProfile: UserProfile
): { score: number; reasoning: string[] } {
  const reasoning: string[] = [];
  const scores: number[] = [];
  const weights: number[] = [];

  // Location (25%)
  const locationScore = calculateLocationScore(property, userProfile);
  scores.push(locationScore.score);
  weights.push(0.25);
  reasoning.push(...locationScore.reasoning);

  // Budget (35%)
  const budgetScore = calculateBudgetScore(property, userProfile);
  scores.push(budgetScore.score);
  weights.push(0.35);
  reasoning.push(...budgetScore.reasoning);

  // Property Type (25%)
  const typeScore = calculatePropertyTypeScore(property, userProfile);
  scores.push(typeScore.score);
  weights.push(0.25);
  reasoning.push(...typeScore.reasoning);

  // Verification (15%)
  const verificationScore = property.is_verified ? 1.0 : 0.5;
  scores.push(verificationScore);
  weights.push(0.15);
  if (property.is_verified) {
    reasoning.push("✓ Property is verified");
  } else {
    reasoning.push("⚠ Property not verified");
  }

  const criteriaScore = scores.reduce((sum, score, idx) => sum + score * weights[idx], 0);
  return { score: Math.min(criteriaScore, 1.0), reasoning };
}

/**
 * Calculate amenities match score
 */
function calculateAmenitiesScore(
  property: Property,
  userProfile: UserProfile
): { score: number; reasoning: string[] } {
  const reasoning: string[] = [];

  if (!userProfile.preferred_amenities || userProfile.preferred_amenities.length === 0) {
    reasoning.push("~ No amenity preferences specified");
    return { score: 0.5, reasoning };
  }

  if (!property.amenities || property.amenities.length === 0) {
    reasoning.push("⚠ No amenities listed");
    return { score: 0.3, reasoning };
  }

  const normalizedUserAmenities = new Set(normalizeAmenities(userProfile.preferred_amenities));
  const normalizedPropertyAmenities = new Set(normalizeAmenities(property.amenities));

  const intersection = new Set([...normalizedUserAmenities].filter((x) => normalizedPropertyAmenities.has(x)));
  const union = new Set([...normalizedUserAmenities, ...normalizedPropertyAmenities]);

  const score = union.size === 0 ? 0.5 : intersection.size / union.size;

  if (intersection.size > 0) {
    reasoning.push(`✓ Matched amenities: ${Array.from(intersection).slice(0, 2).join(", ")}`);
  }

  const missing = new Set([...normalizedUserAmenities].filter((x) => !normalizedPropertyAmenities.has(x)));
  if (missing.size > 0) {
    reasoning.push(`⚠ Missing: ${Array.from(missing).slice(0, 2).join(", ")}`);
  }

  return { score: Math.min(score, 1.0), reasoning };
}

/**
 * Calculate content-based (property similarity) score
 */
function calculateContentScore(
  property: Property,
  similarProperties: Property[]
): { score: number; reasoning: string[] } {
  const reasoning: string[] = [];

  if (similarProperties.length === 0) {
    reasoning.push("~ No similar properties found");
    return { score: 0.5, reasoning };
  }

  let similaritySum = 0;
  let similarCount = 0;

  similarProperties.forEach((similar) => {
    let similarity = 0;

    // Same type (25%)
    if (property.property_type === similar.property_type) {
      similarity += 0.25;
    }

    // Same city (30%)
    if (property.city.toLowerCase() === similar.city.toLowerCase()) {
      similarity += 0.3;
    }

    // Same neighborhood (20%)
    if (property.neighborhood && similar.neighborhood && property.neighborhood.toLowerCase() === similar.neighborhood.toLowerCase()) {
      similarity += 0.2;
    }

    // Price range overlap (15%)
    const priceDiff = Math.abs(property.price - similar.price) / Math.max(property.price, similar.price, 1);
    if (priceDiff < 0.3) {
      similarity += 0.15 * (1 - priceDiff);
    }

    // Bedrooms (10%)
    if (property.bedrooms && similar.bedrooms && property.bedrooms === similar.bedrooms) {
      similarity += 0.1;
    }

    similaritySum += similarity;
    similarCount++;
  });

  const avgSimilarity = similarCount > 0 ? similaritySum / similarCount : 0.5;

  if (avgSimilarity > 0.7) {
    reasoning.push(`✓ High similarity with ${similarCount} properties`);
  } else if (avgSimilarity > 0.4) {
    reasoning.push(`✓ Moderate similarity with ${similarCount} properties`);
  } else {
    reasoning.push(`~ Low similarity with properties`);
  }

  return { score: Math.min(avgSimilarity, 1.0), reasoning };
}

/**
 * Calculate collaborative filtering score
 */
function calculateCollaborativeScore(
  propertyId: string,
  userSummary: UserInteractionSummary,
  similarUserSummaries: UserInteractionSummary[],
  similarityScores: number[]
): { score: number; reasoning: string[] } {
  const reasoning: string[] = [];

  if (similarUserSummaries.length === 0 || similarityScores.length === 0) {
    reasoning.push("~ No similar users found");
    return { score: 0.5, reasoning };
  }

  let weightedScore = 0;
  let totalWeight = 0;
  let countFound = 0;

  similarUserSummaries.forEach((summary, idx) => {
    const weight = summary.interactionWeights.get(propertyId) || 0;

    if (weight > 0) {
      const similarity = similarityScores[idx] || 0;
      weightedScore += weight * similarity;
      totalWeight += similarity;
      countFound++;
    }
  });

  const score = totalWeight > 0 ? Math.min(weightedScore / (totalWeight * 5), 1.0) : 0.3; // Normalize by max weight

  if (countFound > 0) {
    reasoning.push(`✓ ${countFound} similar users interacted with this property`);
  } else {
    reasoning.push("~ Similar users haven't interacted with this property");
  }

  return { score, reasoning };
}

// ============= MAIN RECOMMENDATION ENGINE =============

/**
 * Main recommendation function
 */
async function getRecommendations(
  userId: string,
  limit: number = 20,
  config: Partial<RecommendationConfig> = {}
): Promise<RecommendationResponse> {
  const finalConfig = { ...DEFAULT_CONFIG, ...config };

  // Validate weights sum to 1
  const weightSum =
    finalConfig.criteriaWeight +
    finalConfig.collaborativeWeight +
    finalConfig.amenitiesWeight +
    finalConfig.contentWeight;

  if (Math.abs(weightSum - 1.0) > 0.01) {
    // Normalize
    const factor = 1.0 / weightSum;
    finalConfig.criteriaWeight *= factor;
    finalConfig.collaborativeWeight *= factor;
    finalConfig.amenitiesWeight *= factor;
    finalConfig.contentWeight *= factor;
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY") || "";

  const supabase = createClient(supabaseUrl, supabaseKey);

  // Fetch user profile
  const { data: profileData, error: profileError } = await supabase
    .from("profiles")
    .select(
      `
      id, city, budget_min, budget_max, 
      preferred_property_types, preferred_amenities, 
      preferred_districts, property_type_preferences
    `
    )
    .eq("user_id", userId)
    .single();

  if (profileError || !profileData) {
    throw new Error(`User profile not found: ${profileError?.message}`);
  }

  const userProfile: UserProfile = {
    id: profileData.id,
    city: profileData.city || "unknown",
    budget_min: profileData.budget_min || 0,
    budget_max: profileData.budget_max || 1000000,
    preferred_property_types: profileData.preferred_property_types || [],
    preferred_amenities: profileData.preferred_amenities || [],
    preferred_districts: profileData.preferred_districts || [],
    property_type_preferences: profileData.property_type_preferences || [],
  };

  // Fetch properties
  const { data: propertiesData, error: propertiesError } = await supabase
    .from("properties")
    .select(
      `
      id, title, city, neighborhood, price, price_unit, bedrooms, bathrooms, 
      area, is_verified, property_type, listing_type, amenities, view_count, 
      images, created_at
    `
    )
    .eq("is_published", true)
    .ilike("city", userProfile.city)
    .limit(500);

  if (propertiesError || !propertiesData) {
    throw new Error(`Failed to fetch properties: ${propertiesError?.message}`);
  }

  const properties: Property[] = propertiesData as Property[];

  // Fetch user interactions
  const { data: userInteractionsData, error: userInteractionsError } = await supabase
    .from("user_property_interactions")
    .select("user_id, property_id, interaction_type, timestamp, weight, duration_seconds")
    .eq("user_id", userId);

  if (userInteractionsError) {
    console.error("Failed to fetch user interactions:", userInteractionsError);
  }

  const userInteractions: PropertyInteraction[] = (userInteractionsData || []) as PropertyInteraction[];
  const userSummary = buildUserInteractionSummary(userId, userInteractions);

  // Fetch all users interactions for collaborative filtering
  const { data: allInteractionsData, error: allInteractionsError } = await supabase
    .from("user_property_interactions")
    .select("user_id, property_id, interaction_type, timestamp, weight, duration_seconds");

  if (allInteractionsError) {
    console.error("Failed to fetch all interactions:", allInteractionsError);
  }

  const allInteractions: PropertyInteraction[] = (allInteractionsData || []) as PropertyInteraction[];

  // Build all user summaries
  const allUserSummaries = new Map<string, UserInteractionSummary>();
  const userIds = new Set<string>();

  allInteractions.forEach((interaction) => {
    userIds.add(interaction.user_id);
  });

  userIds.forEach((uid) => {
    const interactions = allInteractions.filter((i) => i.user_id === uid);
    allUserSummaries.set(uid, buildUserInteractionSummary(uid, interactions));
  });

  // Find similar users
  const similarUsers = findSimilarUsers(userId, allUserSummaries, finalConfig.minSimilarityThreshold);

  const similarUserSummaries = similarUsers
    .map((su) => allUserSummaries.get(su.similar_user_id))
    .filter((summary): summary is UserInteractionSummary => summary !== undefined);

  // Score all properties
  const recommendations: RecommendationResult[] = [];

  properties.forEach((property) => {
    // Skip if user already interacted
    if (finalConfig.excludeAlreadyInteracted && userSummary.interactionWeights.has(property.id)) {
      return;
    }

    // Calculate component scores
    const criteriaScore = calculateCriteriaScore(property, userProfile);
    const amenitiesScore = calculateAmenitiesScore(property, userProfile);

    // Content-based: find similar properties
    const similarProperties = properties.filter(
      (p) =>
        p.id !== property.id &&
        p.property_type === property.property_type &&
        p.city === property.city
    );

    const contentScore = calculateContentScore(property, similarProperties);

    // Collaborative score
    let collaborativeScore = { score: 0.5, reasoning: ["~ No collaborative data"] };
    if (similarUserSummaries.length > 0) {
      collaborativeScore = calculateCollaborativeScore(
        property.id,
        userSummary,
        similarUserSummaries,
        similarUsers.map((su) => su.similarity_score)
      );
    }

    // Skip properties with very low criteria match
    if (criteriaScore.score < 0.2) {
      return;
    }

    // Calculate hybrid score
    const hybridScore =
      criteriaScore.score * finalConfig.criteriaWeight +
      collaborativeScore.score * finalConfig.collaborativeWeight +
      amenitiesScore.score * finalConfig.amenitiesWeight +
      contentScore.score * finalConfig.contentWeight;

    // Build breakdown
    const breakdown: ScoringBreakdown = {
      criteriaScore: criteriaScore.score,
      collaborativeScore: collaborativeScore.score,
      amenitiesScore: amenitiesScore.score,
      contentScore: contentScore.score,
      hybridScore,
      reasoning: {
        criteria: criteriaScore.reasoning,
        collaborative: collaborativeScore.reasoning,
        amenities: amenitiesScore.reasoning,
        content: contentScore.reasoning,
      },
    };

    recommendations.push({
      property_id: property.id,
      score: hybridScore,
      breakdown,
      rank: 0,
    });
  });

  // Sort by score descending
  recommendations.sort((a, b) => b.score - a.score);

  // Add ranks
  recommendations.forEach((rec, idx) => {
    rec.rank = idx + 1;
  });

  // Limit results
  const results = recommendations.slice(0, limit);

  return {
    user_id: userId,
    recommendations: results,
    timestamp: new Date().toISOString(),
    metadata: {
      totalPropertiesScored: recommendations.length,
      similarUsersFound: similarUsers.length,
      configuration: finalConfig,
    },
  };
}

// ============= HTTP HANDLER =============

serve(async (req: Request) => {
  // Enable CORS
  if (req.method === "OPTIONS") {
    return new Response("OK", {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    });
  }

  try {
    // Parse request
    const { user_id, limit = 20, config } = await req.json();

    if (!user_id) {
      return new Response(JSON.stringify({ error: "user_id required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Get recommendations
    const result = await getRecommendations(user_id, limit, config);

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (error) {
    console.error("Error:", error);

    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        status: 500,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  }
});
