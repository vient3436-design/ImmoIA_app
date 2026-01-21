import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

// Current onboarding version - increment this to trigger new onboarding for all users
export const CURRENT_ONBOARDING_VERSION = 1;

interface OnboardingStatus {
  id: string;
  user_id: string;
  completed_at: string;
  version: number;
}

export const useOnboardingStatus = () => {
  const { user } = useAuth();
  const [status, setStatus] = useState<OnboardingStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  const fetchStatus = useCallback(async () => {
    if (!user) {
      setStatus(null);
      setNeedsOnboarding(false);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("onboarding_status")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;

      setStatus(data);
      
      // User needs onboarding if:
      // 1. No status record exists, OR
      // 2. Their completed version is less than current version
      const needsIt = !data || data.version < CURRENT_ONBOARDING_VERSION;
      setNeedsOnboarding(needsIt);
    } catch (error) {
      console.error("Error fetching onboarding status:", error);
      setNeedsOnboarding(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const completeOnboarding = async () => {
    if (!user) return { error: new Error("No user") };

    try {
      const { error } = await supabase
        .from("onboarding_status")
        .upsert({
          user_id: user.id,
          completed_at: new Date().toISOString(),
          version: CURRENT_ONBOARDING_VERSION,
        }, {
          onConflict: "user_id"
        });

      if (error) throw error;

      setNeedsOnboarding(false);
      await fetchStatus();
      return { error: null };
    } catch (error) {
      console.error("Error completing onboarding:", error);
      return { error };
    }
  };

  return {
    status,
    loading,
    needsOnboarding,
    completeOnboarding,
    refetch: fetchStatus,
  };
};
