import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useOnboardingStatus } from "@/hooks/useOnboardingStatus";
import OnboardingQuestions from "@/components/OnboardingQuestions";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

const Onboarding = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { needsOnboarding, loading: onboardingLoading, completeOnboarding } = useOnboardingStatus();

  useEffect(() => {
    // If not logged in, redirect to auth
    if (!authLoading && !user) {
      navigate("/auth", { replace: true });
      return;
    }

    // If onboarding is already completed, redirect to home
    if (!onboardingLoading && !needsOnboarding) {
      navigate("/", { replace: true });
    }
  }, [user, authLoading, needsOnboarding, onboardingLoading, navigate]);

  const handleComplete = async () => {
    const { error } = await completeOnboarding();
    if (!error) {
      navigate("/", { replace: true });
    }
  };

  if (authLoading || onboardingLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || !needsOnboarding) {
    return null;
  }

  return <OnboardingQuestions onComplete={handleComplete} />;
};

export default Onboarding;
