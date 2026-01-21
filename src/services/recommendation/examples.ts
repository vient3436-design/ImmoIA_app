/**
 * Hybrid Recommendation Engine - Complete Usage Examples
 * 
 * Real-world examples of how to use the recommendation engine
 * in your ImmoIA application
 */

import {
  getHybridRecommendations,
  getRecommendationsWithOptions,
  getCollaborativeRecommendations,
  getCriteriaBasedRecommendations,
  getAmenitiesBasedRecommendations,
  getContentBasedRecommendations,
  recordInteraction,
  getRecommendationExplanation,
  formatScore,
  getScoreInterpretation,
} from "./hybridClient";

// ============= EXAMPLE 1: Basic Usage in Dashboard =============

/**
 * Show personalized recommendations on user dashboard
 */
export async function showPersonalizedDashboard(userId: string) {
  try {
    // Get top 20 recommendations
    const response = await getHybridRecommendations(userId);

    // Display on dashboard
    console.log(`\n=== PERSONALIZED RECOMMENDATIONS FOR ${userId} ===\n`);

    response.recommendations.forEach((rec) => {
      const scorePercent = formatScore(rec.score);
      const interpretation = getScoreInterpretation(rec.score);

      console.log(`
📍 Property #${rec.rank}
   ID: ${rec.property_id}
   Score: ${scorePercent} (${interpretation})
   
   💰 Criteria Score: ${formatScore(rec.breakdown.criteriaScore)}
      - ${rec.breakdown.reasoning.criteria.join("\n      - ")}
   
   👥 Collaborative Score: ${formatScore(rec.breakdown.collaborativeScore)}
      - ${rec.breakdown.reasoning.collaborative.join("\n      - ")}
   
   🏠 Amenities Score: ${formatScore(rec.breakdown.amenitiesScore)}
      - ${rec.breakdown.reasoning.amenities.join("\n      - ")}
   
   📊 Content Score: ${formatScore(rec.breakdown.contentScore)}
      - ${rec.breakdown.reasoning.content.join("\n      - ")}
      `);
    });

    return response.recommendations;
  } catch (error) {
    console.error("Error fetching recommendations:", error);
    throw error;
  }
}

// ============= EXAMPLE 2: Property View Tracking =============

/**
 * Track when user views a property and update recommendations
 */
export async function onPropertyViewed(userId: string, propertyId: string) {
  try {
    // Record the interaction
    await recordInteraction(userId, propertyId, "view");

    console.log(`✓ Recorded property view: ${propertyId}`);

    // Get fresh recommendations (should change slightly)
    const recommendations = await getHybridRecommendations(userId);

    console.log(`✓ Generated ${recommendations.recommendations.length} recommendations`);

    return recommendations;
  } catch (error) {
    console.error("Error recording view:", error);
  }
}

// ============= EXAMPLE 3: Saved Property Tracking =============

/**
 * Track when user saves a property
 */
export async function onPropertySaved(userId: string, propertyId: string) {
  try {
    // Record the save (weight = 3, higher than view)
    await recordInteraction(userId, propertyId, "save");

    console.log(`✓ Saved property: ${propertyId}`);

    // Get fresh recommendations - collaborative filtering will be more active
    const recommendations = await getHybridRecommendations(userId);

    // Show if any top recommendations share similar properties
    const topRecommendations = recommendations.recommendations.slice(0, 5);

    console.log(`\nTop 5 recommendations based on your save:\n`);
    topRecommendations.forEach((rec) => {
      console.log(
        `- ${rec.property_id}: ${formatScore(rec.score)} ` +

          `(${rec.breakdown.reasoning.collaborative.join(", ")})`
      );
    });

    return recommendations;
  } catch (error) {
    console.error("Error saving property:", error);
  }
}

// ============= EXAMPLE 4: Contact Inquiry Tracking =============

/**
 * Track when user contacts property owner
 */
export async function onPropertyContactInitiated(userId: string, propertyId: string) {
  try {
    // Record the contact (weight = 5, highest signal)
    await recordInteraction(userId, propertyId, "contact");

    console.log(`✓ Recorded contact for property: ${propertyId}`);

    // Get content-based recommendations (similar properties)
    const recommendations = await getContentBasedRecommendations(userId, 10);

    console.log(`\nWe found ${recommendations.recommendations.length} similar properties:\n`);
    recommendations.recommendations.forEach((rec) => {
      console.log(`- ${rec.property_id}: ${formatScore(rec.score)}`);
    });

    return recommendations;
  } catch (error) {
    console.error("Error recording contact:", error);
  }
}

// ============= EXAMPLE 5: Search Results Reranking =============

/**
 * Re-rank search results using recommendations
 */
export async function rerankSearchResults(
  userId: string,
  searchResults: Array<{ id: string; title: string; city: string; price: number }>
) {
  try {
    // Get user's hybrid recommendations
    const response = await getHybridRecommendations(userId);

    const recommendedIds = new Set(response.recommendations.map((r) => r.property_id));
    const recommendationScores = new Map(
      response.recommendations.map((r) => [r.property_id, r.score])
    );

    // Sort search results: recommended first, then non-recommended
    const rerankingComparator = (a: any, b: any) => {
      const aRecommended = recommendedIds.has(a.id);
      const bRecommended = recommendedIds.has(b.id);

      if (aRecommended && !bRecommended) return -1;
      if (!aRecommended && bRecommended) return 1;

      // If both recommended, sort by score
      const aScore = recommendationScores.get(a.id) || 0;
      const bScore = recommendationScores.get(b.id) || 0;

      return bScore - aScore;
    };

    const rerankingResults = [...searchResults].sort(rerankingComparator);

    console.log(`\n=== SEARCH RESULTS RERANKED ===\n`);
    rerankingResults.forEach((result, idx) => {
      const isRecommended = recommendedIds.has(result.id);
      const score = recommendationScores.get(result.id);
      console.log(
        `${idx + 1}. ${result.title} (${isRecommended ? `⭐ ${formatScore(score)}` : "Not recommended"})`
      );
    });

    return rerankingResults;
  } catch (error) {
    console.error("Error reranking results:", error);
    return searchResults; // Fallback to original order
  }
}

// ============= EXAMPLE 6: Personalized Email Campaign =============

/**
 * Generate personalized recommendations for email campaign
 */
export async function generateEmailRecommendations(userId: string) {
  try {
    // Get high-quality recommendations
    const response = await getHybridRecommendations(userId);

    // Filter for high-quality matches (score >= 0.7)
    const topRecommendations = response.recommendations
      .filter((r) => r.score >= 0.7)
      .slice(0, 5); // Top 5

    // Generate email content
    const emailContent = {
      subject: `${topRecommendations.length} New Properties We Think You'll Love - ImmoIA`,
      preheader: `Check out these ${topRecommendations.length} handpicked properties matching your preferences`,
      properties: topRecommendations.map((rec) => ({
        propertyId: rec.property_id,
        matchScore: formatScore(rec.score),
        matchQuality: getScoreInterpretation(rec.score),
        explanation: getRecommendationExplanation(rec),
      })),
    };

    console.log(`\n=== EMAIL CAMPAIGN CONTENT ===\n`);
    console.log(`Subject: ${emailContent.subject}`);
    console.log(`Preheader: ${emailContent.preheader}\n`);

    emailContent.properties.forEach((prop) => {
      console.log(`
Property: ${prop.propertyId}
Match Score: ${prop.matchScore} (${prop.matchQuality})
Why we recommend this:
${prop.explanation}
---`);
    });

    return emailContent;
  } catch (error) {
    console.error("Error generating email recommendations:", error);
  }
}

// ============= EXAMPLE 7: Different Recommendation Strategies =============

/**
 * Show different recommendation strategies
 */
export async function compareRecommendationStrategies(userId: string) {
  try {
    console.log(`\n=== COMPARING RECOMMENDATION STRATEGIES ===\n`);

    // Strategy 1: Hybrid (default)
    const hybrid = await getHybridRecommendations(userId);
    console.log(`1. HYBRID (Balanced):
   Top recommendation: ${hybrid.recommendations[0]?.property_id}
   Score: ${formatScore(hybrid.recommendations[0]?.score || 0)}\n`);

    // Strategy 2: Collaborative (discover from similar users)
    const collaborative = await getCollaborativeRecommendations(userId, 10);
    console.log(`2. COLLABORATIVE (Discover from Similar Users):
   Top recommendation: ${collaborative.recommendations[0]?.property_id}
   Score: ${formatScore(collaborative.recommendations[0]?.score || 0)}\n`);

    // Strategy 3: Criteria-based (strict preferences)
    const criteria = await getCriteriaBasedRecommendations(userId, 10);
    console.log(`3. CRITERIA-BASED (Strict Preference Match):
   Top recommendation: ${criteria.recommendations[0]?.property_id}
   Score: ${formatScore(criteria.recommendations[0]?.score || 0)}\n`);

    // Strategy 4: Amenities-based (feature focused)
    const amenities = await getAmenitiesBasedRecommendations(userId, 10);
    console.log(`4. AMENITIES-BASED (Feature-Focused):
   Top recommendation: ${amenities.recommendations[0]?.property_id}
   Score: ${formatScore(amenities.recommendations[0]?.score || 0)}\n`);

    // Strategy 5: Content-based (similar to viewed)
    const content = await getContentBasedRecommendations(userId, 10);
    console.log(`5. CONTENT-BASED (Similar to Your Interests):
   Top recommendation: ${content.recommendations[0]?.property_id}
   Score: ${formatScore(content.recommendations[0]?.score || 0)}\n`);
  } catch (error) {
    console.error("Error comparing strategies:", error);
  }
}

// ============= EXAMPLE 8: Debug Recommendation Scores =============

/**
 * Debug why a specific property was/wasn't recommended
 */
export async function debugPropertyScore(userId: string, propertyId: string) {
  try {
    const response = await getHybridRecommendations(userId);

    const recommendation = response.recommendations.find((r) => r.property_id === propertyId);

    if (recommendation) {
      console.log(`\n=== RECOMMENDATION DETAILS FOR ${propertyId} ===\n`);
      console.log(`Rank: #${recommendation.rank}`);
      console.log(`Overall Score: ${formatScore(recommendation.score)}\n`);

      console.log(`COMPONENT BREAKDOWN:`);
      console.log(`- Criteria Score: ${formatScore(recommendation.breakdown.criteriaScore)}`);
      console.log(`  ${recommendation.breakdown.reasoning.criteria.join("\n  ")}\n`);

      console.log(`- Collaborative Score: ${formatScore(recommendation.breakdown.collaborativeScore)}`);
      console.log(`  ${recommendation.breakdown.reasoning.collaborative.join("\n  ")}\n`);

      console.log(`- Amenities Score: ${formatScore(recommendation.breakdown.amenitiesScore)}`);
      console.log(`  ${recommendation.breakdown.reasoning.amenities.join("\n  ")}\n`);

      console.log(`- Content Score: ${formatScore(recommendation.breakdown.contentScore)}`);
      console.log(`  ${recommendation.breakdown.reasoning.content.join("\n  ")}\n`);
    } else {
      console.log(
        `\n⚠ Property ${propertyId} is NOT in the top ${response.recommendations.length} recommendations.`
      );
      console.log("This could mean:");
      console.log("- You've already interacted with it");
      console.log("- It doesn't match your preferences well");
      console.log("- It's in a different city than your preference");
    }
  } catch (error) {
    console.error("Error debugging score:", error);
  }
}

// ============= EXAMPLE 9: Fresh Recommendations Hook =============

/**
 * React Hook for fresh recommendations
 */
export function useRecommendations(userId: string | null) {
  // NOTE: This assumes you have React Query or similar installed
  /*
  const { data, isLoading, error, refetch } = useQuery(
    ['recommendations', userId],
    () => getHybridRecommendations(userId!),
    {
      enabled: !!userId,
      staleTime: 3600000, // 1 hour
      cacheTime: 86400000, // 24 hours
    }
  );

  return { recommendations: data, isLoading, error, refetch };
  */
}

// ============= EXAMPLE 10: Batch Processing =============

/**
 * Process recommendations for multiple users (e.g., bulk email campaign)
 */
export async function processBulkRecommendations(userIds: string[]) {
  console.log(`\n=== PROCESSING ${userIds.length} USERS ===\n`);

  const results = new Map<string, { success: boolean; count: number; topScore: number }>();

  for (const userId of userIds) {
    try {
      const response = await getHybridRecommendations(userId);

      results.set(userId, {
        success: true,
        count: response.recommendations.length,
        topScore: response.recommendations[0]?.score || 0,
      });

      console.log(
        `✓ User ${userId}: ${response.recommendations.length} recommendations (top: ${formatScore(response.recommendations[0]?.score || 0)})`
      );
    } catch (error) {
      results.set(userId, {
        success: false,
        count: 0,
        topScore: 0,
      });

      console.log(`✗ User ${userId}: Failed`);
    }

    // Be nice to the API - small delay between requests
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  // Summary
  const successful = Array.from(results.values()).filter((r) => r.success).length;
  const avgRecommendations =
    Array.from(results.values())
      .filter((r) => r.success)
      .reduce((sum, r) => sum + r.count, 0) / successful;

  console.log(`\n=== SUMMARY ===`);
  console.log(`Total Users: ${userIds.length}`);
  console.log(`Successful: ${successful}`);
  console.log(`Failed: ${userIds.length - successful}`);
  console.log(`Average Recommendations: ${avgRecommendations.toFixed(0)}`);

  return results;
}

export default {
  showPersonalizedDashboard,
  onPropertyViewed,
  onPropertySaved,
  onPropertyContactInitiated,
  rerankSearchResults,
  generateEmailRecommendations,
  compareRecommendationStrategies,
  debugPropertyScore,
  processBulkRecommendations,
};
