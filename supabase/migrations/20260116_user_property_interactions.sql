-- Create interaction type enum for tracking different user actions
CREATE TYPE public.interaction_type AS ENUM ('view', 'save', 'contact', 'share', 'report');

-- Create user_property_interactions table to track all user-property interactions
-- This is essential for the collaborative filtering recommendation engine
CREATE TABLE public.user_property_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  interaction_type interaction_type NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  -- Weight for different interaction types (used in scoring)
  -- Views: 1 point, Saves: 3 points, Contacts: 5 points
  weight INTEGER NOT NULL DEFAULT 1,
  -- Additional metadata for future analysis
  duration_seconds INTEGER, -- For views: how long user spent viewing
  metadata JSONB, -- Store additional context if needed
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  -- Ensure we don't duplicate saves/contacts for the same property
  UNIQUE(user_id, property_id, interaction_type) WHERE interaction_type IN ('save', 'contact')
);

-- Enable RLS
ALTER TABLE public.user_property_interactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own interactions"
  ON public.user_property_interactions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create interactions"
  ON public.user_property_interactions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own interactions"
  ON public.user_property_interactions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create indexes for fast queries (critical for recommendation engine performance)
CREATE INDEX idx_interactions_user_id ON public.user_property_interactions(user_id);
CREATE INDEX idx_interactions_property_id ON public.user_property_interactions(property_id);
CREATE INDEX idx_interactions_type ON public.user_property_interactions(interaction_type);
CREATE INDEX idx_interactions_timestamp ON public.user_property_interactions(timestamp DESC);
CREATE INDEX idx_interactions_user_timestamp ON public.user_property_interactions(user_id, timestamp DESC);

-- Create a materialized view for efficient collaborative filtering queries
CREATE MATERIALIZED VIEW public.user_preference_matrix AS
SELECT 
  u1.user_id,
  u2.user_id as similar_user_id,
  COUNT(DISTINCT CASE WHEN u1.property_id = u2.property_id THEN u1.property_id END)::FLOAT /
  GREATEST(
    COUNT(DISTINCT u1.property_id),
    COUNT(DISTINCT u2.property_id)
  ) as jaccard_similarity
FROM public.user_property_interactions u1
JOIN public.user_property_interactions u2 ON u1.property_id = u2.property_id
WHERE u1.user_id != u2.user_id
GROUP BY u1.user_id, u2.user_id
HAVING COUNT(DISTINCT u1.property_id) >= 2; -- Only similar users with at least 2 shared properties

-- Create index on the materialized view
CREATE INDEX idx_user_preference_user_id ON public.user_preference_matrix(user_id);
CREATE INDEX idx_user_preference_similarity ON public.user_preference_matrix(jaccard_similarity DESC);

-- Add trigger for updated_at on interactions
CREATE TRIGGER update_interactions_updated_at
  BEFORE UPDATE ON public.user_property_interactions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Store user preferences more explicitly for content-based filtering
-- Update profiles to include preferred amenities and districts
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS preferred_amenities TEXT[];
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS preferred_districts TEXT[];
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS property_type_preferences TEXT[];
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS interaction_preferences JSONB DEFAULT '{}'::jsonb;
