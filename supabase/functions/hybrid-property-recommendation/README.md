/**
 * Hybrid Property Recommendation Engine - Configuration & Deployment Guide
 * 
 * DEPLOYMENT INSTRUCTIONS
 * ======================
 * 
 * 1. Initialize the Supabase Function:
 *    supabase functions new hybrid-property-recommendation
 * 
 * 2. Copy the index.ts file from supabase/functions/hybrid-property-recommendation/
 * 
 * 3. Create secrets (if needed for API):
 *    supabase secrets set SUPABASE_URL="your_supabase_url"
 *    supabase secrets set SUPABASE_ANON_KEY="your_anon_key"
 * 
 * 4. Deploy:
 *    supabase functions deploy hybrid-property-recommendation
 * 
 * 5. Test:
 *    curl -X POST https://[project-id].supabase.co/functions/v1/hybrid-property-recommendation \
 *      -H "Authorization: Bearer eyJ..." \
 *      -H "Content-Type: application/json" \
 *      -d '{"user_id":"[user_uuid]","limit":20}'
 * 
 * ============================================================================
 */

/**
 * REQUEST FORMAT
 * ==============
 */

interface RecommendationRequest {
  // Required: User ID to get recommendations for
  user_id: string;

  // Optional: Number of recommendations to return (default: 20)
  limit?: number;

  // Optional: Override default configuration
  config?: {
    // Weight for criteria-based scoring (0-1)
    criteriaWeight?: number;

    // Weight for collaborative filtering (0-1)
    collaborativeWeight?: number;

    // Weight for amenities matching (0-1)
    amenitiesWeight?: number;

    // Weight for content-based filtering (0-1)
    contentWeight?: number;

    // Minimum similarity threshold for collaborative filtering (0-1)
    minSimilarityThreshold?: number;

    // Minimum interactions required for collaborative filtering
    minInteractionThreshold?: number;

    // Whether to exclude already interacted properties
    excludeAlreadyInteracted?: boolean;
  };
}

/**
 * RESPONSE FORMAT
 * ===============
 */

interface RecommendationResponse {
  // Target user ID
  user_id: string;

  // Array of recommendations sorted by score (descending)
  recommendations: Array<{
    // Property ID
    property_id: string;

    // Final hybrid score (0-1)
    score: number;

    // Ranking position
    rank: number;

    // Detailed scoring breakdown
    breakdown: {
      // Criteria-based score
      criteriaScore: number;

      // Collaborative filtering score
      collaborativeScore: number;

      // Amenities matching score
      amenitiesScore: number;

      // Content-based score
      contentScore: number;

      // Final hybrid score
      hybridScore: number;

      // Reasoning for each component
      reasoning: {
        criteria: string[];
        collaborative: string[];
        amenities: string[];
        content: string[];
      };
    };
  }>;

  // Response timestamp
  timestamp: string;

  // Metadata about the recommendation process
  metadata: {
    // Total properties scored
    totalPropertiesScored: number;

    // Number of similar users found
    similarUsersFound: number;

    // Configuration used
    configuration: {
      criteriaWeight: number;
      collaborativeWeight: number;
      amenitiesWeight: number;
      contentWeight: number;
      minSimilarityThreshold: number;
      minInteractionThreshold: number;
      maxResults: number;
      excludeAlreadyInteracted: boolean;
    };
  };
}

/**
 * SCORING EXPLANATION
 * ====================
 * 
 * The hybrid engine combines 4 different recommendation strategies:
 * 
 * 1. CRITERIA-BASED SCORING (35% weight by default)
 *    ==========================================
 *    Matches properties against explicit user preferences:
 *    - Location (25%): City and district preferences
 *    - Budget (35%): Price range matching using Gaussian distribution
 *    - Property Type (25%): Preferred types (apartment, house, etc.)
 *    - Verification (15%): Bonus for verified properties
 * 
 *    Formula: Weighted average of sub-scores
 *    Hard Filter: Score must be >= 0.2 to be recommended
 * 
 * 
 * 2. COLLABORATIVE FILTERING (30% weight by default)
 *    ================================================
 *    Finds similar users and recommends their properties:
 *    - Computes user similarity using weighted Jaccard index
 *    - Weights: view=1, save=3, contact=5, share=2, report=-2
 *    - Recommends properties from similar users not yet interacted with
 *    - Similarity threshold: 0.15 by default (15%)
 * 
 *    Formula: Weighted average of similar users' interaction weights
 *    Benefits: Finds novel recommendations based on user patterns
 * 
 * 
 * 3. AMENITIES SCORING (20% weight by default)
 *    ==========================================
 *    Matches property amenities with user preferences:
 *    - Uses normalized amenity names for comparison
 *    - Calculates Jaccard similarity between amenity sets
 *    - Categories: Interior, Security, Accessibility, Outdoor, Convenience, Services
 * 
 *    Formula: |matched amenities| / |all unique amenities|
 * 
 * 
 * 4. CONTENT-BASED FILTERING (15% weight by default)
 *    ================================================
 *    Finds properties similar to ones user interacted with:
 *    - Property Type (25%): Same type as user's interacted properties
 *    - City (30%): Same city
 *    - Neighborhood (20%): Same district
 *    - Price Range (15%): Within 30% of typical user price
 *    - Bedrooms (10%): Same number of bedrooms
 * 
 *    Formula: Average similarity with interacted properties
 * 
 * 
 * FINAL HYBRID SCORE
 * ==================
 * score = (criteria × 0.35) + (collaborative × 0.30) + (amenities × 0.20) + (content × 0.15)
 * 
 * All scores are normalized to 0-1 range
 * Properties sorted by score descending
 */

/**
 * USAGE EXAMPLES
 * ==============
 */

// Example 1: Basic recommendation
const basicRequest = {
  user_id: "550e8400-e29b-41d4-a716-446655440000",
  limit: 20,
};

// Example 2: Custom weight configuration
const customWeightRequest = {
  user_id: "550e8400-e29b-41d4-a716-446655440000",
  limit: 15,
  config: {
    // Emphasize collaborative filtering
    criteriaWeight: 0.25,
    collaborativeWeight: 0.50,
    amenitiesWeight: 0.15,
    contentWeight: 0.10,
  },
};

// Example 3: Stricter similarity threshold
const strictSimilarityRequest = {
  user_id: "550e8400-e29b-41d4-a716-446655440000",
  limit: 20,
  config: {
    minSimilarityThreshold: 0.3, // Only very similar users
  },
};

/**
 * CLIENT USAGE (TypeScript/JavaScript)
 * =====================================
 */

/*
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(supabaseUrl, supabaseKey);

// Call the Edge Function
const { data, error } = await supabase.functions.invoke(
  "hybrid-property-recommendation",
  {
    body: {
      user_id: userId,
      limit: 20,
      config: {
        // Optional custom weights
        criteriaWeight: 0.35,
        collaborativeWeight: 0.30,
        amenitiesWeight: 0.20,
        contentWeight: 0.15,
      },
    },
  }
);

if (error) {
  console.error("Recommendation error:", error);
} else {
  console.log("Recommendations:", data.recommendations);
  
  // Access detailed scoring breakdown
  data.recommendations.forEach((rec) => {
    console.log(`Property ${rec.property_id}:`);
    console.log(`  Score: ${rec.score.toFixed(2)}`);
    console.log(`  Criteria: ${rec.breakdown.criteriaScore.toFixed(2)}`);
    console.log(`  Collaborative: ${rec.breakdown.collaborativeScore.toFixed(2)}`);
    console.log(`  Amenities: ${rec.breakdown.amenitiesScore.toFixed(2)}`);
    console.log(`  Content: ${rec.breakdown.contentScore.toFixed(2)}`);
    console.log(`  Reasoning:`, rec.breakdown.reasoning);
  });
}
*/

/**
 * DATABASE REQUIREMENTS
 * =====================
 * 
 * The function requires the following tables to exist:
 * 
 * 1. profiles
 *    - id (UUID)
 *    - user_id (UUID, FK to auth.users)
 *    - city (text)
 *    - budget_min (integer)
 *    - budget_max (integer)
 *    - preferred_property_types (text[])
 *    - preferred_amenities (text[])
 *    - preferred_districts (text[])
 *    - property_type_preferences (text[])
 * 
 * 2. properties
 *    - id (UUID)
 *    - title (text)
 *    - city (text)
 *    - neighborhood (text, nullable)
 *    - price (integer)
 *    - price_unit (text)
 *    - bedrooms (integer, nullable)
 *    - bathrooms (integer, nullable)
 *    - area (integer, nullable)
 *    - is_verified (boolean)
 *    - property_type (enum: studio|apartment|house|room|villa)
 *    - listing_type (enum: rent|sale|colocation|short_term)
 *    - amenities (text[])
 *    - view_count (integer)
 *    - images (text[], nullable)
 *    - is_published (boolean)
 *    - created_at (timestamp)
 * 
 * 3. user_property_interactions
 *    - id (UUID)
 *    - user_id (UUID, FK)
 *    - property_id (UUID, FK)
 *    - interaction_type (enum: view|save|contact|share|report)
 *    - timestamp (timestamp)
 *    - weight (integer)
 *    - duration_seconds (integer, nullable)
 *    - metadata (jsonb, nullable)
 *    - created_at (timestamp)
 * 
 * 4. Optional: Materialized View user_preference_matrix
 *    For optimized collaborative filtering queries
 */

/**
 * PERFORMANCE CONSIDERATIONS
 * ===========================
 * 
 * Cold Start Optimization:
 * - Users with < 2 interactions skip collaborative filtering (falls back to criteria + amenities + content)
 * - Minimum similarity threshold prevents noisy recommendations
 * - Content-based fallback ensures recommendations even for new users
 * 
 * Database Query Optimization:
 * - Use indexes on: user_id, property_id, interaction_type, timestamp
 * - Materialized view for pre-computed user similarities (optional)
 * - Query limits: 500 properties per city to prevent timeouts
 * 
 * Caching Strategy (application layer):
 * - Cache recommendations for 1 hour per user
 * - Invalidate on new interaction (view, save, contact)
 * - Cache user profiles for 24 hours
 * 
 * Scalability:
 * - Function timeout: Typically 60-120 seconds
 * - Max properties per city: 500 (configurable)
 * - Typical processing: 50-100ms for 100 properties
 */

/**
 * ALGORITHM GUARANTEES
 * ====================
 * 
 * ✅ Deterministic: Same user + inputs always produce same results
 * ✅ No AI/LLM: Pure mathematical algorithms, no external APIs
 * ✅ Explainable: Full reasoning for each score component
 * ✅ No Cold Start Issues: Works for brand new users (falls back to criteria + content)
 * ✅ Fair: All users treated equally, no bias beyond preferences
 * ✅ Fast: O(n*m) complexity where n=properties, m=users, optimized with limits
 * ✅ No Privacy Issues: All processing local to Supabase
 * 
 * Properties NOT Recommended:
 * - Already interacted with by user (can be overridden in config)
 * - Criteria score < 0.2 (too different from preferences)
 * - Different city from user preference (configurable)
 * - Same city but criteria score < 0.3 after filtering
 */

export { basicRequest, customWeightRequest, strictSimilarityRequest };
