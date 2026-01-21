/**
 * Centralized Supabase Service Layer
 * All Supabase operations go through this service for consistency, error handling, and security
 * 
 * Benefits:
 * - Single source of truth for all Supabase calls
 * - Centralized error handling
 * - Type safety
 * - Easy to audit and maintain
 * - Facilitates testing
 */

import { supabase } from "@/integrations/supabase/client";
import { User, Session, AuthError } from "@supabase/supabase-js";

// ==================== AUTH SERVICE ====================

interface SignUpData {
  email: string;
  password: string;
  fullName?: string;
  whatsappNumber?: string;
  redirectTo?: string;
}

interface SignUpResult {
  success: boolean;
  user?: User;
  session?: Session;
  error?: string;
  errorCode?: string;
}

/**
 * Signs up a new user with email and password
 */
export async function signUp(data: SignUpData): Promise<SignUpResult> {
  try {
    const { email, password, fullName = "", whatsappNumber = "", redirectTo = `${window.location.origin}/` } = data;

    // Validate inputs
    if (!email || !password) {
      return {
        success: false,
        error: "Email and password are required",
        errorCode: "invalid_input",
      };
    }

    const { data: authData, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectTo,
        data: {
          full_name: fullName.trim(),
          whatsapp_number: whatsappNumber.trim() || null,
        },
      },
    });

    if (error) {
      return {
        success: false,
        error: error.message,
        errorCode: error.code || "auth_error",
      };
    }

    return {
      success: true,
      user: authData.user ?? undefined,
      session: authData.session ?? undefined,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || "Signup failed",
      errorCode: "unknown_error",
    };
  }
}

interface SignInData {
  email: string;
  password: string;
}

interface SignInResult {
  success: boolean;
  user?: User;
  session?: Session;
  error?: string;
  errorCode?: string;
}

/**
 * Signs in a user with email and password
 */
export async function signIn(data: SignInData): Promise<SignInResult> {
  try {
    const { email, password } = data;

    if (!email || !password) {
      return {
        success: false,
        error: "Email and password are required",
        errorCode: "invalid_input",
      };
    }

    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return {
        success: false,
        error: error.message,
        errorCode: error.code || "auth_error",
      };
    }

    return {
      success: true,
      user: authData.user ?? undefined,
      session: authData.session ?? undefined,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || "Sign in failed",
      errorCode: "unknown_error",
    };
  }
}

/**
 * Signs in with OAuth provider
 */
export async function signInWithOAuth(provider: "google" | "github" | "facebook"): Promise<SignInResult> {
  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/`,
      },
    });

    if (error) {
      return {
        success: false,
        error: error.message,
        errorCode: error.code || "oauth_error",
      };
    }

    return {
      success: true,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || `${provider} sign in failed`,
      errorCode: "unknown_error",
    };
  }
}

/**
 * Sends OTP via SMS
 */
export async function sendOTP(phone: string): Promise<{ success: boolean; error?: string; errorCode?: string }> {
  try {
    if (!phone) {
      return {
        success: false,
        error: "Phone number is required",
        errorCode: "invalid_input",
      };
    }

    const { error } = await supabase.auth.signInWithOtp({
      phone,
    });

    if (error) {
      return {
        success: false,
        error: error.message,
        errorCode: error.code || "otp_error",
      };
    }

    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || "Failed to send OTP",
      errorCode: "unknown_error",
    };
  }
}

/**
 * Verifies OTP code
 */
export async function verifyOTP(
  phone: string,
  token: string
): Promise<SignInResult> {
  try {
    if (!phone || !token) {
      return {
        success: false,
        error: "Phone and verification code are required",
        errorCode: "invalid_input",
      };
    }

    const { data: authData, error } = await supabase.auth.verifyOtp({
      phone,
      token,
      type: "sms",
    });

    if (error) {
      return {
        success: false,
        error: error.message,
        errorCode: error.code || "otp_error",
      };
    }

    return {
      success: true,
      user: authData.user ?? undefined,
      session: authData.session ?? undefined,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || "OTP verification failed",
      errorCode: "unknown_error",
    };
  }
}

/**
 * Requests password reset email
 */
export async function resetPasswordRequest(
  email: string,
  redirectTo: string = `${window.location.origin}/auth/reset-password`
): Promise<{ success: boolean; error?: string; errorCode?: string }> {
  try {
    if (!email) {
      return {
        success: false,
        error: "Email is required",
        errorCode: "invalid_input",
      };
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    });

    if (error) {
      return {
        success: false,
        error: error.message,
        errorCode: error.code || "reset_error",
      };
    }

    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || "Password reset request failed",
      errorCode: "unknown_error",
    };
  }
}

/**
 * Updates user password
 */
export async function updatePassword(newPassword: string): Promise<{ success: boolean; error?: string; errorCode?: string }> {
  try {
    if (!newPassword || newPassword.length < 6) {
      return {
        success: false,
        error: "Password must be at least 6 characters",
        errorCode: "invalid_password",
      };
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      return {
        success: false,
        error: error.message,
        errorCode: error.code || "update_error",
      };
    }

    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || "Password update failed",
      errorCode: "unknown_error",
    };
  }
}

/**
 * Signs out the current user
 */
export async function signOut(): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.auth.signOut();

    if (error) {
      return {
        success: false,
        error: error.message,
      };
    }

    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || "Sign out failed",
    };
  }
}

/**
 * Gets current session
 */
export async function getSession(): Promise<{ session: Session | null; error?: string }> {
  try {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      return {
        session: null,
        error: error.message,
      };
    }

    return { session: data?.session ?? null };
  } catch (err: any) {
    return {
      session: null,
      error: err.message || "Failed to get session",
    };
  }
}

/**
 * Gets current user
 */
export async function getCurrentUser(): Promise<{ user: User | null; error?: string }> {
  try {
    const { data, error } = await supabase.auth.getUser();

    if (error) {
      return {
        user: null,
        error: error.message,
      };
    }

    return { user: data?.user ?? null };
  } catch (err: any) {
    return {
      user: null,
      error: err.message || "Failed to get user",
    };
  }
}

// ==================== PROFILE SERVICE ====================

interface UserProfile {
  id: string;
  user_id: string;
  full_name: string | null;
  email?: string;
  phone: string | null;
  avatar_url: string | null;
  bio: string | null;
  city: string | null;
  user_type: "seeker" | "owner" | "both" | null;
}

/**
 * Gets user profile
 */
export async function getProfile(userId: string): Promise<{ profile: UserProfile | null; error?: string }> {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        // Not found - this is expected for new users
        return { profile: null };
      }
      return { profile: null, error: error.message };
    }

    return { profile: data as UserProfile };
  } catch (err: any) {
    return {
      profile: null,
      error: err.message || "Failed to fetch profile",
    };
  }
}

/**
 * Updates user profile
 */
export async function updateProfile(
  userId: string,
  updates: Partial<UserProfile>
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!userId) {
      return {
        success: false,
        error: "User ID is required",
      };
    }

    const { error } = await supabase
      .from("profiles")
      .update(updates)
      .eq("user_id", userId);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || "Failed to update profile",
    };
  }
}

/**
 * Creates user profile (for new users after signup)
 */
export async function createProfile(
  userId: string,
  data: Partial<UserProfile>
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!userId) {
      return {
        success: false,
        error: "User ID is required",
      };
    }

    const { error } = await supabase.from("profiles").insert({
      user_id: userId,
      ...data,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || "Failed to create profile",
    };
  }
}

// ==================== PROPERTY SERVICE ====================

interface Property {
  id: string;
  title: string;
  description?: string;
  price: number;
  city: string;
  property_type: string;
}

/**
 * Gets all properties (with pagination)
 */
export async function getProperties(
  limit: number = 20,
  offset: number = 0
): Promise<{ properties: Property[]; total: number; error?: string }> {
  try {
    const { data, error, count } = await supabase
      .from("properties")
      .select("*", { count: "exact" })
      .eq("is_published", true)
      .range(offset, offset + limit - 1)
      .order("created_at", { ascending: false });

    if (error) {
      return { properties: [], total: 0, error: error.message };
    }

    return {
      properties: (data || []) as Property[],
      total: count || 0,
    };
  } catch (err: any) {
    return {
      properties: [],
      total: 0,
      error: err.message || "Failed to fetch properties",
    };
  }
}

/**
 * Gets a single property
 */
export async function getProperty(id: string): Promise<{ property: Property | null; error?: string }> {
  try {
    const { data, error } = await supabase.from("properties").select("*").eq("id", id).single();

    if (error) {
      return { property: null, error: error.message };
    }

    return { property: data as Property };
  } catch (err: any) {
    return {
      property: null,
      error: err.message || "Failed to fetch property",
    };
  }
}

// ==================== ERROR HELPER ====================

/**
 * Gets user-friendly error message based on error code and language
 */
export function getErrorMessage(error: any, language: "fr" | "en" = "en"): string {
  const message = error?.message || error?.error_description || error?.toString() || "";
  const code = error?.code || "";

  const errorMap: Record<string, Record<string, string>> = {
    user_already_exists: {
      fr: "Un compte existe déjà avec cet email. Veuillez vous connecter.",
      en: "An account already exists with this email. Please sign in.",
    },
    invalid_credentials: {
      fr: "L'email ou le mot de passe est incorrect.",
      en: "Email or password is incorrect.",
    },
    invalid_grant: {
      fr: "L'email ou le mot de passe est incorrect.",
      en: "Email or password is incorrect.",
    },
    email_not_confirmed: {
      fr: "Veuillez confirmer votre email avant de vous connecter.",
      en: "Please confirm your email before signing in.",
    },
    email_address_not_authorized: {
      fr: "Cet email n'est pas autorisé.",
      en: "This email is not authorized.",
    },
    too_many_requests: {
      fr: "Trop de tentatives. Veuillez réessayer dans quelques minutes.",
      en: "Too many attempts. Please try again in a few minutes.",
    },
    weak_password: {
      fr: "Le mot de passe est trop faible. Utilisez au moins 6 caractères.",
      en: "Password is too weak. Use at least 6 characters.",
    },
    invalid_email: {
      fr: "L'adresse email n'est pas valide.",
      en: "The email address is not valid.",
    },
    signup_disabled: {
      fr: "Les inscriptions sont temporairement désactivées.",
      en: "Sign ups are temporarily disabled.",
    },
    otp_expired: {
      fr: "Le code de vérification a expiré. Veuillez réessayer.",
      en: "The verification code has expired. Please try again.",
    },
    otp_invalid: {
      fr: "Le code de vérification est incorrect.",
      en: "The verification code is incorrect.",
    },
  };

  // Check if error code matches
  if (code && errorMap[code]) {
    return errorMap[code][language];
  }

  // Check if message contains known patterns
  for (const [key, translations] of Object.entries(errorMap)) {
    if (message.toLowerCase().includes(key.toLowerCase())) {
      return translations[language];
    }
  }

  // Check for specific patterns in message
  if (message.toLowerCase().includes("already registered") || message.toLowerCase().includes("already exists")) {
    return language === "fr"
      ? "Un compte existe déjà avec cet email. Veuillez vous connecter."
      : "An account already exists with this email. Please sign in.";
  }

  if (message.toLowerCase().includes("invalid login credentials")) {
    return language === "fr"
      ? "L'email ou le mot de passe est incorrect."
      : "Email or password is incorrect.";
  }

  if (message.toLowerCase().includes("rate limit") || message.toLowerCase().includes("429")) {
    return language === "fr"
      ? "Trop de tentatives. Veuillez patienter avant de réessayer."
      : "Too many attempts. Please wait before trying again.";
  }

  if (message.toLowerCase().includes("session")) {
    return language === "fr"
      ? "Votre session a expiré. Veuillez vous reconnecter."
      : "Your session has expired. Please sign in again.";
  }

  // Default error message
  return language === "fr"
    ? "Une erreur est survenue. Veuillez réessayer."
    : "An error occurred. Please try again.";
}
