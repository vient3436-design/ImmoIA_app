/**
 * Collaborative Filtering Module
 * Implements user-to-user similarity computation using interaction patterns
 * Recommends properties that similar users have interacted with
 */

/**
 * Collaborative Filtering Module
 * Supabase Edge Function compatible (Deno)
 */

/* =======================
   TYPES & CONSTANTES
   ======================= */

export type InteractionType = 'view' | 'save' | 'contact';

export type PropertyInteraction = {
  user_id: string;
  property_id: string;
  interaction_type: InteractionType;
};

export type UserInteractionSummary = {
  userId: string;
  totalInteractions: number;
  viewedProperties: Set<string>;
  savedProperties: Set<string>;
  contactedProperties: Set<string>;
  interactionWeights: Map<string, number>;
};

export type UserSimilarity = {
  user_id: string;
  similar_user_id: string;
  similarity_score: number;
};

export const INTERACTION_WEIGHTS: Record<InteractionType, number> = {
  view: 1,
  save: 3,
  contact: 5,
};

/**
 * Builds an aggregated interaction summary for a user
 * Used for collaborative filtering calculations
 *
 * @param interactions - All interactions for a specific user
 * @returns Aggregated user interaction summary
 */
export function buildUserInteractionSummary(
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
    // Track by interaction type
    switch (interaction.interaction_type) {
      case 'view':
        summary.viewedProperties.add(interaction.property_id);
        break;
      case 'save':
        summary.savedProperties.add(interaction.property_id);
        break;
      case 'contact':
        summary.contactedProperties.add(interaction.property_id);
        break;
    }

    // Accumulate weighted interactions
    const currentWeight = summary.interactionWeights.get(interaction.property_id) || 0;
    const weight = INTERACTION_WEIGHTS[interaction.interaction_type] || 1;
    summary.interactionWeights.set(interaction.property_id, currentWeight + weight);
  });

  return summary;
}

/**
 * Calculates Jaccard similarity between two users based on their property interactions
 * Jaccard similarity = |intersection| / |union| of interacted properties
 *
 * Formula: sim(u1, u2) = |P(u1) ∩ P(u2)| / |P(u1) ∪ P(u2)|
 * where P(u) is the set of properties a user has interacted with
 *
 * @param user1Summary - First user's interaction summary
 * @param user2Summary - Second user's interaction summary
 * @returns Similarity score between 0 and 1
 */
export function calculateJaccardSimilarity(
  user1Summary: UserInteractionSummary,
  user2Summary: UserInteractionSummary
): number {
  // Get all unique property IDs for both users
  const allProperties = new Set([
    ...user1Summary.viewedProperties,
    ...user1Summary.savedProperties,
    ...user1Summary.contactedProperties,
    ...user2Summary.viewedProperties,
    ...user2Summary.savedProperties,
    ...user2Summary.contactedProperties,
  ]);

  // Get intersection
  const intersection = new Set(
    [...allProperties].filter((propId) => {
      const user1Has =
        user1Summary.viewedProperties.has(propId) ||
        user1Summary.savedProperties.has(propId) ||
        user1Summary.contactedProperties.has(propId);
      const user2Has =
        user2Summary.viewedProperties.has(propId) ||
        user2Summary.savedProperties.has(propId) ||
        user2Summary.contactedProperties.has(propId);
      return user1Has && user2Has;
    })
  );

  // Jaccard similarity
  if (allProperties.size === 0) return 0;
  return intersection.size / allProperties.size;
}

/**
 * Calculates weighted Jaccard similarity considering interaction types
 * Gives more weight to stronger signals (saves/contacts) vs weak signals (views)
 *
 * Formula: sim(u1, u2) = Σ(weights of shared properties) / Σ(weights of all properties)
 *
 * @param user1Summary - First user's interaction summary
 * @param user2Summary - Second user's interaction summary
 * @returns Weighted similarity score between 0 and 1
 */
export function calculateWeightedJaccardSimilarity(
  user1Summary: UserInteractionSummary,
  user2Summary: UserInteractionSummary
): number {
  // Get all unique property IDs
  const allProperties = new Set([
    ...user1Summary.interactionWeights.keys(),
    ...user2Summary.interactionWeights.keys(),
  ]);

  if (allProperties.size === 0) return 0;

  // Calculate weighted intersection and union
  let weightedIntersection = 0;
  let weightedUnion = 0;

  allProperties.forEach((propId) => {
    const weight1 = user1Summary.interactionWeights.get(propId) || 0;
    const weight2 = user2Summary.interactionWeights.get(propId) || 0;

    // For intersection, use minimum of both weights (conservative approach)
    if (weight1 > 0 && weight2 > 0) {
      weightedIntersection += Math.min(weight1, weight2);
    }

    // For union, use maximum of both weights
    weightedUnion += Math.max(weight1, weight2);
  });

  if (weightedUnion === 0) return 0;
  return weightedIntersection / weightedUnion;
}

/**
 * Finds similar users based on collaborative filtering
 * Uses weighted Jaccard similarity for more accurate results
 *
 * @param userId - Target user ID
 * @param allUsersSummaries - Map of userId to UserInteractionSummary
 * @param minSimilarityThreshold - Minimum similarity score to consider (0-1)
 * @returns Array of similar users sorted by similarity (descending)
 */
export function findSimilarUsers(
  userId: string,
  allUsersSummaries: Map<string, UserInteractionSummary>,
  minSimilarityThreshold: number = 0.15
): UserSimilarity[] {
  const targetUserSummary = allUsersSummaries.get(userId);
  if (!targetUserSummary) return [];

  const similarities: UserSimilarity[] = [];

  allUsersSummaries.forEach((otherUserSummary, otherUserId) => {
    // Skip self-comparison
    if (otherUserId === userId) return;

    // Skip users with too few interactions
    if (otherUserSummary.totalInteractions < 1) return;

    // Calculate similarity
    const similarity = calculateWeightedJaccardSimilarity(targetUserSummary, otherUserSummary);

    // Only include if above threshold
    if (similarity >= minSimilarityThreshold) {
      similarities.push({
        user_id: userId,
        similar_user_id: otherUserId,
        similarity_score: similarity,
      });
    }
  });

  // Sort by similarity score (descending)
  similarities.sort((a, b) => b.similarity_score - a.similarity_score);

  return similarities;
}

/**
 * Calculates collaborative filtering score for a property
 * Based on how many similar users have interacted with this property
 *
 * @param propertyId - Property to score
 * @param targetUserSummary - Target user's interaction summary
 * @param similarUsersSummaries - Summaries of similar users
 * @param similarUserScores - Similarity scores of similar users
 * @returns Score between 0-1 and reasoning
 */
export function calculateCollaborativeScore(
  propertyId: string,
  targetUserSummary: UserInteractionSummary,
  similarUsersSummaries: UserInteractionSummary[],
  similarUserScores: number[]
): { score: number; reasoning: string[] } {
  const reasoning: string[] = [];

  // Skip if target user already interacted with this property
  if (targetUserSummary.interactionWeights.has(propertyId)) {
    return { score: 0, reasoning: ['Property already interacted with'] };
  }

  if (similarUsersSummaries.length === 0) {
    return { score: 0, reasoning: ['No similar users found'] };
  }

  // Calculate how many similar users have interacted with this property
  let totalWeightedSignal = 0;
  let interactedCount = 0;
  const interactedSimilarUsers: string[] = [];

  similarUsersSummaries.forEach((userSummary, idx) => {
    const userWeight = userSummary.interactionWeights.get(propertyId) || 0;
    if (userWeight > 0) {
      interactedCount++;
      totalWeightedSignal += userWeight * similarUserScores[idx];
      interactedSimilarUsers.push(`${userSummary.userId} (similarity: ${(similarUserScores[idx] * 100).toFixed(0)}%)`);
    }
  });

  if (interactedCount === 0) {
    return { score: 0, reasoning: ['Similar users not interested in this property'] };
  }

  // Normalize score
  const maxPossibleSignal = similarUsersSummaries.length * 5 * 1.0; // 5 = max interaction weight, 1.0 = max similarity
  const normalizedScore = Math.min(totalWeightedSignal / maxPossibleSignal, 1.0);

  reasoning.push(
    `✓ ${interactedCount} similar users interested (${(normalizedScore * 100).toFixed(0)}% alignment)`
  );

  // Add top similar users for transparency
  if (interactedSimilarUsers.length > 0) {
    reasoning.push(`  Similar users: ${interactedSimilarUsers.slice(0, 3).join(', ')}`);
  }

  return { score: normalizedScore, reasoning };
}

/**
 * Gets properties that similar users have interacted with
 * Used to generate the pool of candidate properties for collaborative filtering
 *
 * @param similarUsersSummaries - Summaries of similar users
 * @param targetUserSummary - Target user's summary (to exclude already seen properties)
 * @returns Set of candidate property IDs
 */
export function getCandidatePropertiesFromSimilarUsers(
  similarUsersSummaries: UserInteractionSummary[],
  targetUserSummary: UserInteractionSummary
): Set<string> {
  const candidates = new Set<string>();

  similarUsersSummaries.forEach((userSummary) => {
    userSummary.interactionWeights.forEach((weight, propertyId) => {
      // Only add if target user hasn't already interacted with it
      if (!targetUserSummary.interactionWeights.has(propertyId)) {
        candidates.add(propertyId);
      }
    });
  });

  return candidates;
}
