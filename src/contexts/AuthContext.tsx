/**
 * Auth Context & Provider
 * Manages authentication state globally across the application
 * 
 * Improvements:
 * - Better error handling
 * - Session management
 * - Auth state consistency
 * - Type safety
 */

import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isAuthenticated: boolean;
  error: string | null;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Hook to use auth context
 * Throws error if used outside AuthProvider
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

/**
 * Auth Provider Component
 * Manages authentication state and provides it to all child components
 */
export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initialize auth state on mount
  useEffect(() => {
    let isMounted = true;

    const initializeAuth = async () => {
      try {
        // First, set up the auth state listener
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          (_event, session) => {
            if (isMounted) {
              setSession(session);
              setUser(session?.user ?? null);
              setError(null);
              setLoading(false);
            }
          }
        );

        // Then check for existing session
        const { data: { session: initialSession }, error: sessionError } = await supabase.auth.getSession();

        if (isMounted) {
          if (sessionError) {
            console.error("Error getting initial session:", sessionError);
            setError(sessionError.message);
            setSession(null);
            setUser(null);
          } else {
            setSession(initialSession);
            setUser(initialSession?.user ?? null);
          }
          setLoading(false);
        }

        return () => subscription.unsubscribe();
      } catch (err: any) {
        if (isMounted) {
          console.error("Auth initialization error:", err);
          setError(err.message || "Failed to initialize authentication");
          setLoading(false);
        }
      }
    };

    const unsubscribe = initializeAuth();

    return () => {
      isMounted = false;
      unsubscribe?.then((fn) => fn?.());
    };
  }, []);

  /**
   * Sign out the current user
   */
  const signOut = useCallback(async () => {
    try {
      setLoading(true);
      const { error } = await supabase.auth.signOut();

      if (error) {
        setError(error.message);
        throw error;
      }

      setUser(null);
      setSession(null);
      setError(null);
    } catch (err: any) {
      const errorMessage = err.message || "Failed to sign out";
      setError(errorMessage);
      console.error("Sign out error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const contextValue: AuthContextType = {
    user,
    session,
    loading,
    isAuthenticated: !!user && !!session,
    error,
    signOut,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};
