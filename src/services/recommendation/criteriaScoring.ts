/**
 * Criteria-Based Scoring Module
 * Implements content-based filtering using user preferences and property features
 * This module scores properties based on explicit user preferences (budget, location, type, etc.)
 */



/**
 * Calculates a criteria score based on user preferences and property features
 * Score ranges from 0 to 1, where 1 is a perfect match
 *
 * @param property - The property to score
 * @param userProfile - The user's preferences and profile
 * @returns Score between 0-1, and reasoning for the score
 */
export function calculateCriteriaScore(
  property: Property,
  userProfile: UserProfile
): { score: number; reasoning: string[] } {
  const reasoning: string[] = [];
  const scores: number[] = [];
  const weights: number[] = [];

  // 1. Location Match (25% of criteria score)
  const locationScore = calculateLocationScore(property, userProfile);
  scores.push(locationScore.score);
  weights.push(0.25);
  reasoning.push(...locationScore.reasoning);

  // 2. Budget Match (30% of criteria score)
  const budgetScore = calculateBudgetScore(property, userProfile);
  scores.push(budgetScore.score);
  weights.push(0.3);
  reasoning.push(...budgetScore.reasoning);

  // 3. Property Type Match (25% of criteria score)
  const typeScore = calculatePropertyTypeScore(property, userProfile);
  scores.push(typeScore.score);
  weights.push(0.25);
  reasoning.push(...typeScore.reasoning);

  // 4. Verification Status Bonus (20% of criteria score)
  const verificationScore = property.is_verified ? 1.0 : 0.6;
  scores.push(verificationScore);
  weights.push(0.2);
  if (property.is_verified) {
    reasoning.push('✓ Property is verified');
  } else {
    reasoning.push('⚠ Property is not verified (reduced score)');
  }

  // Calculate weighted average
  const criteriaScore = scores.reduce((sum, score, idx) => sum + score * weights[idx], 0);

  return {
    score: Math.min(criteriaScore, 1.0),
    reasoning,
  };
}

/**
 * Scores location match between property and user preferences
 * Considers city and neighborhood preferences
 *
 * @param property - The property
 * @param userProfile - The user profile
 * @returns Score and reasoning
 */
function calculateLocationScore(
  property: Property,
  userProfile: UserProfile
): { score: number; reasoning: string[] } {
  const reasoning: string[] = [];
  let score = 0;

  // Check if property is in preferred city (must match)
  if (property.city.toLowerCase() === userProfile.city.toLowerCase()) {
    score += 0.5;
    reasoning.push(`✓ Located in preferred city: ${property.city}`);
  } else {
    reasoning.push(`✗ Property in different city (${property.city} vs ${userProfile.city})`);
    return { score: 0.2, reasoning }; // Low score for wrong city
  }

  // Check if property is in preferred districts (if specified)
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
      reasoning.push(`✓ In preferred district: ${property.neighborhood}`);
    } else {
      score += 0.1;
      reasoning.push(`✓ Different neighborhood: ${property.neighborhood}`);
    }
  } else if (property.neighborhood) {
    score += 0.3;
    reasoning.push(`✓ In area: ${property.neighborhood}`);
  } else {
    score += 0.2;
    reasoning.push('⚠ Neighborhood information not available');
  }

  return { score: Math.min(score, 1.0), reasoning };
}

/**
 * Scores how well the property price matches the user's budget
 * Uses a Gaussian distribution centered on the user's budget range mid-point
 *
 * @param property - The property
 * @param userProfile - The user profile
 * @returns Score and reasoning
 */
function calculateBudgetScore(
  property: Property,
  userProfile: UserProfile
): { score: number; reasoning: string[] } {
  const reasoning: string[] = [];

  const budgetMin = userProfile.budget_min;
  const budgetMax = userProfile.budget_max;
  const budgetMid = (budgetMin + budgetMax) / 2;
  const budgetRange = budgetMax - budgetMin;

  // Handle edge cases
  if (budgetRange === 0) {
    return {
      score: property.price === budgetMin ? 1.0 : 0.5,
      reasoning: [`Budget: ${property.price} (target: ${budgetMin})`],
    };
  }

  // Calculate deviation from budget mid-point
  const deviation = Math.abs(property.price - budgetMid);
  const deviationPercent = (deviation / budgetRange) * 100;

  // Use Gaussian-like scoring: closer to mid-point = higher score
  // Score = 1 - (deviation^2 / (range^2)) with penalties for extreme deviations
  let score = Math.exp(-((deviation * deviation) / (budgetRange * budgetRange)));

  if (property.price < budgetMin) {
    score *= 0.95; // Slightly penalize under-budget
    reasoning.push(
      `✓ Below budget: ${property.price} (${deviationPercent.toFixed(1)}% below target)`
    );
  } else if (property.price > budgetMax) {
    score *= 0.85; // Penalize over-budget
    reasoning.push(
      `⚠ Above budget: ${property.price} (${deviationPercent.toFixed(1)}% above limit)`
    );
  } else if (Math.abs(property.price - budgetMid) < budgetRange * 0.1) {
    score = Math.min(score * 1.1, 1.0); // Bonus for being close to ideal
    reasoning.push(`✓ Perfect budget match: ${property.price}`);
  } else {
    reasoning.push(`✓ Within budget range: ${property.price}`);
  }

  return { score: Math.min(Math.max(score, 0), 1.0), reasoning };
}

/**
 * Scores property type preference match
 * Checks if the property type matches user preferences
 *
 * @param property - The property
 * @param userProfile - The user profile
 * @returns Score and reasoning
 */
function calculatePropertyTypeScore(
  property: Property,
  userProfile: UserProfile
): { score: number; reasoning: string[] } {
  const reasoning: string[] = [];

  // If user has no preferences, give neutral score
  if (!userProfile.preferred_property_types || userProfile.preferred_property_types.length === 0) {
    reasoning.push(`✓ Property type: ${property.property_type}`);
    return { score: 0.7, reasoning };
  }

  // Check for exact type match
  const hasTypeMatch = userProfile.preferred_property_types.some(
    (type) => type.toLowerCase() === property.property_type.toLowerCase()
  );

  if (hasTypeMatch) {
    reasoning.push(`✓ Exact type match: ${property.property_type}`);
    return { score: 1.0, reasoning };
  }

  // Check for close matches (e.g., studio/apartment, room/studio)
  const closeMatches: Record<string, string[]> = {
    studio: ['apartment', 'room'],
    apartment: ['studio'],
    house: ['villa'],
    villa: ['house'],
    room: ['studio'],
  };

  const hasCloseMatch = closeMatches[property.property_type]?.some((type) =>
    userProfile.preferred_property_types.some((pref) => pref.toLowerCase() === type.toLowerCase())
  );

  if (hasCloseMatch) {
    reasoning.push(`~ Close type match: ${property.property_type}`);
    return { score: 0.7, reasoning };
  }

  reasoning.push(`✗ Type mismatch: ${property.property_type}`);
  return { score: 0.3, reasoning };
}

/**
 * Calculate a simple feature match score based on bedroom/bathroom preferences
 * (Optional enhancement for future expansion)
 *
 * @param property - The property
 * @returns Score and reasoning
 */
export function calculateFeatureScore(
  property: Property
): { score: number; reasoning: string[] } {
  const reasoning: string[] = [];
  let score = 0.5; // Base score

  if (property.bedrooms && property.bedrooms >= 1) {
    score = Math.min(score + 0.2, 1.0);
    reasoning.push(`✓ Has ${property.bedrooms} bedroom(s)`);
  }

  if (property.bathrooms && property.bathrooms >= 1) {
    score = Math.min(score + 0.15, 1.0);
    reasoning.push(`✓ Has ${property.bathrooms} bathroom(s)`);
  }

  if (property.area && property.area > 0) {
    score = Math.min(score + 0.15, 1.0);
    reasoning.push(`✓ Area: ${property.area}m²`);
  }

  return { score, reasoning };
}
