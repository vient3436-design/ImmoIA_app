# Hybrid Property Recommendation Engine - Deployment & Configuration

## Quick Start

### 1. Prerequisites
- Supabase project created
- Deno runtime available
- Required database tables and migrations applied

### 2. Deploy Edge Function

```bash
# Initialize the function
supabase functions new hybrid-property-recommendation

# Copy the index.ts file to:
# supabase/functions/hybrid-property-recommendation/index.ts

# Deploy to Supabase
supabase functions deploy hybrid-property-recommendation
```

### 3. Verify Deployment

```bash
# Test the function
curl -X POST https://[project-id].supabase.co/functions/v1/hybrid-property-recommendation \
  -H "Authorization: Bearer [your-anon-key]" \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "[user-uuid]",
    "limit": 20
  }'
```

## Configuration

### Environment Variables
No special environment variables needed. The function uses:
- `SUPABASE_URL` (provided by Supabase runtime)
- `SUPABASE_ANON_KEY` (provided by Supabase runtime)

### Database Schema Required

#### Enum Types
```sql
CREATE TYPE interaction_type AS ENUM ('view', 'save', 'contact', 'share', 'report');
CREATE TYPE property_type AS ENUM ('studio', 'apartment', 'house', 'room', 'villa');
CREATE TYPE listing_type AS ENUM ('rent', 'sale', 'colocation', 'short_term');
```

#### Profiles Table
```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  city TEXT,
  budget_min INTEGER DEFAULT 0,
  budget_max INTEGER DEFAULT 1000000,
  preferred_property_types TEXT[],
  preferred_amenities TEXT[],
  preferred_districts TEXT[],
  property_type_preferences TEXT[],
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### Properties Table
```sql
CREATE TABLE properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  city TEXT NOT NULL,
  neighborhood TEXT,
  price INTEGER NOT NULL,
  price_unit TEXT DEFAULT 'month',
  bedrooms INTEGER,
  bathrooms INTEGER,
  area INTEGER,
  is_verified BOOLEAN DEFAULT FALSE,
  property_type property_type NOT NULL,
  listing_type listing_type NOT NULL,
  amenities TEXT[],
  view_count INTEGER DEFAULT 0,
  images TEXT[],
  is_published BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_properties_city ON properties(city);
CREATE INDEX idx_properties_published ON properties(is_published);
```

#### Interactions Table
```sql
CREATE TABLE user_property_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  interaction_type interaction_type NOT NULL,
  timestamp TIMESTAMP DEFAULT NOW(),
  weight INTEGER DEFAULT 1,
  duration_seconds INTEGER,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, property_id, interaction_type) WHERE interaction_type IN ('save', 'contact')
);

CREATE INDEX idx_interactions_user_id ON user_property_interactions(user_id);
CREATE INDEX idx_interactions_property_id ON user_property_interactions(property_id);
CREATE INDEX idx_interactions_type ON user_property_interactions(interaction_type);
CREATE INDEX idx_interactions_timestamp ON user_property_interactions(timestamp DESC);
```

## Performance Tuning

### Option 1: Basic Setup (Small Dataset)
```typescript
// Default config works fine for < 1000 properties/city
const config = {
  criteriaWeight: 0.35,
  collaborativeWeight: 0.30,
  amenitiesWeight: 0.20,
  contentWeight: 0.15,
};
```

### Option 2: Optimized for Speed
```typescript
const config = {
  criteriaWeight: 0.50,        // Emphasize criteria over collaborative
  collaborativeWeight: 0.20,    // Reduce collaborative (expensive)
  amenitiesWeight: 0.20,
  contentWeight: 0.10,
  minSimilarityThreshold: 0.25, // Higher threshold = fewer similar users
};
```

### Option 3: Optimized for Quality
```typescript
const config = {
  criteriaWeight: 0.30,
  collaborativeWeight: 0.40,    // Higher weight for better discovery
  amenitiesWeight: 0.20,
  contentWeight: 0.10,
  minSimilarityThreshold: 0.10, // Lower threshold = more similar users
};
```

## Monitoring

### Key Metrics to Track

```sql
-- Average recommendation score per user
SELECT 
  DATE_TRUNC('day', created_at) as date,
  AVG(score) as avg_score,
  COUNT(*) as total_recs
FROM recommendations_log
GROUP BY date;

-- Similar users found
SELECT 
  user_id,
  AVG(similar_users_found) as avg_similar_users
FROM recommendations_log
GROUP BY user_id;

-- Properties scored
SELECT 
  AVG(total_properties_scored) as avg_properties,
  MIN(total_properties_scored) as min_properties,
  MAX(total_properties_scored) as max_properties
FROM recommendations_log;

-- Function execution time
SELECT 
  function_name,
  COUNT(*) as calls,
  AVG(execution_time_ms) as avg_time_ms,
  MAX(execution_time_ms) as max_time_ms
FROM function_logs
GROUP BY function_name;
```

### Setting Up Monitoring

```typescript
// Add to index.ts for monitoring
const startTime = Date.now();

// ... recommendation logic ...

const executionTime = Date.now() - startTime;
console.log({
  user_id: userId,
  execution_time_ms: executionTime,
  properties_scored: recommendations.length,
  similar_users_found: similarUsers.length,
  timestamp: new Date().toISOString(),
});
```

## Caching Strategy

### Client-Side Caching (Recommended)
```typescript
import { useQuery } from '@tanstack/react-query';

const useRecommendations = (userId: string) => {
  return useQuery({
    queryKey: ['recommendations', userId],
    queryFn: () => getHybridRecommendations(userId),
    staleTime: 3600000, // 1 hour
    cacheTime: 86400000, // 24 hours
  });
};

// Invalidate on new interaction
const onPropertySaved = async (propertyId: string) => {
  await recordInteraction(userId, propertyId, 'save');
  queryClient.invalidateQueries(['recommendations', userId]);
};
```

### Server-Side Caching (Optional)
Use Redis or Supabase with cached recommendations:
```typescript
// Pseudo-code for server-side cache
const cachedRecs = await redis.get(`recs:${userId}`);
if (cachedRecs) return JSON.parse(cachedRecs);

const recommendations = await getRecommendations(userId);
await redis.setex(`recs:${userId}`, 3600, JSON.stringify(recommendations));
return recommendations;
```

## Troubleshooting

### Issue: "User profile not found"
**Solution**: Ensure user has profile record
```sql
INSERT INTO profiles (user_id, city, budget_min, budget_max)
VALUES ('[user-uuid]', 'Paris', 500, 2000)
ON CONFLICT(user_id) DO UPDATE SET
  city = EXCLUDED.city,
  budget_min = EXCLUDED.budget_min,
  budget_max = EXCLUDED.budget_max;
```

### Issue: "No recommendations returned"
**Possible causes**:
1. No properties in user's city
2. Criteria score threshold too high
3. User has already interacted with all properties

**Debug**:
```typescript
// Check what's being scored
console.log('Properties in city:', properties.length);
console.log('Properties after filtering:', recommendations.length);
console.log('Average score:', recommendations.reduce((a,b) => a + b.score, 0) / recommendations.length);
```

### Issue: Slow response time (> 1 second)
**Solutions**:
1. Reduce properties fetched (set limit)
2. Increase similarity threshold (fewer collaborative matches)
3. Use server-side caching
4. Optimize database indexes

### Issue: "Recommendation weights sum to X"
**This is expected**. The engine automatically normalizes weights to sum to 1.0

## Scalability

### Single Function Instance
- **Max properties per call**: 500 (configurable)
- **Max users for collaboration**: Unlimited
- **Typical response time**: 50-200ms
- **Timeout**: 60 seconds (Supabase default)

### Scaling Beyond Limits

For very large datasets:
1. **Pre-compute similar users**: Use materialized view
2. **Batch process recommendations**: Generate offline
3. **Cache aggressively**: 6+ hours per user
4. **Geographic sharding**: Separate functions per region

```sql
-- Materialized view for pre-computed similarities
CREATE MATERIALIZED VIEW user_similarities AS
SELECT 
  u1.user_id,
  u2.user_id as similar_user_id,
  COUNT(DISTINCT u1.property_id)::FLOAT / 
  GREATEST(
    COUNT(DISTINCT u1.property_id),
    COUNT(DISTINCT u2.property_id)
  ) as similarity_score
FROM user_property_interactions u1
JOIN user_property_interactions u2 ON u1.property_id = u2.property_id
WHERE u1.user_id != u2.user_id
GROUP BY u1.user_id, u2.user_id
HAVING COUNT(DISTINCT u1.property_id) >= 2;

CREATE INDEX idx_user_similarities ON user_similarities(user_id);
REFRESH MATERIALIZED VIEW user_similarities; -- Run nightly
```

## A/B Testing

Use configuration variants to test different algorithms:

```typescript
// Variant A: Collaborative emphasis
const variantA = {
  criteriaWeight: 0.25,
  collaborativeWeight: 0.50,
  amenitiesWeight: 0.15,
  contentWeight: 0.10,
};

// Variant B: Criteria emphasis
const variantB = {
  criteriaWeight: 0.50,
  collaborativeWeight: 0.20,
  amenitiesWeight: 0.20,
  contentWeight: 0.10,
};

// Assign users to variants
const variant = userId.charCodeAt(0) % 2 === 0 ? variantA : variantB;
const recommendations = await getRecommendationsWithOptions(userId, { config: variant });
```

## Production Checklist

- [ ] All database migrations applied
- [ ] RLS policies configured
- [ ] Indexes created for performance
- [ ] Edge Function deployed
- [ ] CORS properly configured
- [ ] Error handling tested
- [ ] Performance baseline established
- [ ] Monitoring set up
- [ ] Caching strategy implemented
- [ ] Fallback plan for function failures
- [ ] Documentation updated
- [ ] Team trained on system
- [ ] Rollback plan prepared

## Support & Maintenance

### Weekly Tasks
- Check error logs for issues
- Monitor average response time
- Verify data quality in recommendations

### Monthly Tasks
- Refresh materialized views
- Review weight configuration
- Analyze recommendation quality
- Update performance baselines

### Quarterly Tasks
- A/B test algorithm variants
- Update documentation
- Review and optimize slow queries
- Plan for scaling if needed
