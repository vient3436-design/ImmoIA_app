-- Create onboarding_status table to track completed onboarding per user
CREATE TABLE public.onboarding_status (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  completed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.onboarding_status ENABLE ROW LEVEL SECURITY;

-- Users can view their own onboarding status
CREATE POLICY "Users can view their own onboarding status"
ON public.onboarding_status
FOR SELECT
USING (auth.uid() = user_id);

-- Users can insert their own onboarding status
CREATE POLICY "Users can insert their own onboarding status"
ON public.onboarding_status
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own onboarding status
CREATE POLICY "Users can update their own onboarding status"
ON public.onboarding_status
FOR UPDATE
USING (auth.uid() = user_id);

-- Add trigger for automatic timestamp updates
CREATE TRIGGER update_onboarding_status_updated_at
BEFORE UPDATE ON public.onboarding_status
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add index for faster lookups
CREATE INDEX idx_onboarding_status_user_id ON public.onboarding_status(user_id);
CREATE INDEX idx_onboarding_status_version ON public.onboarding_status(version);