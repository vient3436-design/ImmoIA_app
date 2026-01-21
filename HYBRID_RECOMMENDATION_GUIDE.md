# Hybrid Property Recommendation Engine - Supabase Function Config

## Function Configuration

This Edge Function implements a 100% autonomous, hybrid property recommendation engine without any LLM or AI APIs.

## Installation

### Step 1: Create the function in Supabase
```bash
supabase functions new hybrid-property-recommendation
```

### Step 2: Deploy
```bash
supabase functions deploy hybrid-property-recommendation
```

### Step 3: Test locally (optional)
```bash
supabase functions serve
```

Then in another terminal:
```bash
curl -X POST http://localhost:54321/functions/v1/hybrid-property-recommendation \
  -H "Content-Type: application/json" \
  -d '{"user_id":"[user_uuid]","limit":20}'
```

## Algorithm Overview

### 1. Criteria-Based Scoring (35%)
Matches properties against user preferences:
- **Location**: City and neighborhood matching (25%)
- **Budget**: Gaussian distribution around preferred range (35%)
- **Property Type**: Type preferences (25%)
- **Verification**: Verified status bonus (15%)

### 2. Collaborative Filtering (30%)
Finds similar users and their properties:
- **User Similarity**: Weighted Jaccard index based on interactions
- **Interaction Weights**: view=1, save=3, contact=5, share=2, report=-2
- **Recommendation**: Properties from similar users not yet interacted with

### 3. Amenities Scoring (20%)
Matches amenities with preferences:
- **Amenity Categories**: Interior, Security, Accessibility, Outdoor, Convenience, Services
- **Similarity Metric**: Jaccard index of amenity sets
- **Bonus**: Extra points for additional amenities

### 4. Content-Based Filtering (15%)
Recommends similar properties:
- **Type Similarity**: Same property type (25%)
- **Location**: Same city (30%)
- **Neighborhood**: Same district (20%)
- **Price Range**: Similar price point (15%)
- **Features**: Same bedrooms count (10%)

## Key Features

✅ **No AI/LLM**: Pure classical recommendation algorithms
✅ **Deterministic**: Same inputs always produce same results
✅ **Explainable**: Full reasoning breakdown for each recommendation
✅ **Cold Start Friendly**: Works for new users with fallback strategies
✅ **Privacy Focused**: All processing local to Supabase, no external APIs
✅ **Scalable**: O(n*m) complexity with optimizations
✅ **Fair**: No bias beyond user preferences

## Database Requirements

### Tables Required:
1. **profiles**
   - user_id, city, budget_min, budget_max
   - preferred_property_types, preferred_amenities, preferred_districts, property_type_preferences

2. **properties**
   - id, title, city, neighborhood, price, price_unit
   - bedrooms, bathrooms, area, is_verified, property_type, listing_type
   - amenities, view_count, images, is_published, created_at

3. **user_property_interactions**
   - user_id, property_id, interaction_type, timestamp, weight
   - duration_seconds, metadata, created_at

### Enums:
- `interaction_type`: view, save, contact, share, report
- `property_type`: studio, apartment, house, room, villa
- `listing_type`: rent, sale, colocation, short_term

## API Reference

### Request
```json
{
  "user_id": "550e8400-e29b-41d4-a716-446655440000",
  "limit": 20,
  "config": {
    "criteriaWeight": 0.35,
    "collaborativeWeight": 0.30,
    "amenitiesWeight": 0.20,
    "contentWeight": 0.15,
    "minSimilarityThreshold": 0.15,
    "excludeAlreadyInteracted": true
  }
}
```

### Response
```json
{
  "user_id": "550e8400-e29b-41d4-a716-446655440000",
  "recommendations": [
    {
      "property_id": "uuid",
      "score": 0.87,
      "rank": 1,
      "breakdown": {
        "criteriaScore": 0.85,
        "collaborativeScore": 0.92,
        "amenitiesScore": 0.78,
        "contentScore": 0.81,
        "hybridScore": 0.87,
        "reasoning": {
          "criteria": ["✓ City match: Paris", "✓ Good budget match: 1200..."],
          "collaborative": ["✓ 3 similar users interacted with this property"],
          "amenities": ["✓ Matched amenities: furnished, wifi"],
          "content": ["✓ High similarity with 5 properties"]
        }
      }
    }
  ],
  "timestamp": "2024-01-19T12:00:00Z",
  "metadata": {
    "totalPropertiesScored": 487,
    "similarUsersFound": 12,
    "configuration": {...}
  }
}
```

## Usage Example (TypeScript)

```typescript
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(supabaseUrl, supabaseKey);

const { data, error } = await supabase.functions.invoke(
  "hybrid-property-recommendation",
  {
    body: {
      user_id: userId,
      limit: 20,
      config: {
        criteriaWeight: 0.35,
        collaborativeWeight: 0.30,
        amenitiesWeight: 0.20,
        contentWeight: 0.15,
      },
    },
  }
);

if (error) console.error(error);
else {
  data.recommendations.forEach((rec) => {
    console.log(`Property: ${rec.property_id}, Score: ${rec.score.toFixed(2)}`);
    console.log("Reasoning:", rec.breakdown.reasoning);
  });
}
```

## Performance Tuning

### For Large Datasets:
- Increase `minSimilarityThreshold` to 0.25+ to reduce similar users
- Reduce property limit from 500 to 200
- Cache results for 1-6 hours per user
- Use materialized views for user similarity matrix

### For Cold Start Users:
- Default weights already optimize for this
- Content + Criteria = 50% of score helps without interactions
- Consider pre-computing recommendations for popular properties

### Caching Strategy:
```
User A - Last recommendation: cached
User B - New interaction (view) - invalidate User B cache
User C - No interactions today - 24h cache
```

## Monitoring & Logs

### Key Metrics to Track:
- Average recommendation score per user
- Number of similar users found
- Cache hit rate
- Function execution time
- Properties scored per call

### Enable Logging:
```typescript
console.log("Starting recommendations for user:", userId);
console.error("Profile not found:", error);
```

## Cost Estimation

- **Per call**: ~2000 database reads (profiles, properties, interactions)
- **Storage**: Minimal (only querying, not storing recommendations)
- **Time**: 50-200ms typical, max 60s timeout
- **Scalability**: Handles 10k+ properties per city efficiently

## Migration from Old System

If migrating from another recommendation system:

1. Keep existing interaction data (will be auto-migrated)
2. Ensure user profiles have preferences filled
3. Run initial batch recommendations:
   ```bash
   for user_id in $(get_all_users); do
     curl -X POST .../hybrid-property-recommendation \
       -d "{\"user_id\":\"$user_id\",\"limit\":20}"
   done
   ```
4. Cache results for 6 hours initially
5. Monitor quality metrics

## Security & Privacy

✅ **Authentication**: Uses Supabase auth
✅ **RLS**: Respects table-level RLS policies
✅ **Data**: Never stored externally, all processing in Supabase
✅ **Deterministic**: No randomness, fully reproducible
✅ **Auditable**: Full reasoning provided for each score

## Troubleshooting

### "User profile not found"
- Ensure user has a profile in the `profiles` table
- Check foreign key relationship: profiles.user_id → auth.users.id

### "Failed to fetch properties"
- Verify `is_published = true` on properties
- Check city name matches user's city preference exactly
- Ensure property data has required fields (price, type, city)

### No recommendations returned
- Check criteria score threshold (default: 0.2 minimum)
- Verify user preferences are set (budget, city, etc.)
- May indicate no good property matches exist

### Slow response times
- Reduce property limit (from 500 to 200)
- Increase similarity threshold to reduce collaborative candidates
- Consider caching at application level

## Future Improvements

- Pre-compute user similarity matrix (materialized view)
- Add district/neighborhood entity tables for better matching
- Implement seasonal/temporal factors
- Add property view duration analysis
- A/B testing framework for weight configurations
- Bulk recommendation generation for marketing campaigns

## References

- [Jaccard Similarity](https://en.wikipedia.org/wiki/Jaccard_index)
- [Collaborative Filtering](https://en.wikipedia.org/wiki/Collaborative_filtering)
- [Content-Based Filtering](https://en.wikipedia.org/wiki/Recommender_system#Content-based_filtering)
- [Gaussian Distribution](https://en.wikipedia.org/wiki/Normal_distribution)
