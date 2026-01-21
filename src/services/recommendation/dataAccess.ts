/**
 * Data Access Layer for Recommendation Engine
 * Handles all database queries and data retrieval from Supabase
 * Implements caching and efficient batch operations
 */



/**
 * Fetches user profile with preferences from database
 *
 * @param userId - User ID to fetch
 * @returns User profile or null if not found
 */
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select(
        `
        id,
        city,
        budget_min,
        budget_max,
        preferred_property_types,
        preferred_amenities,
        preferred_districts,
        property_type_preferences
      `
      )
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      console.error('Error fetching user profile:', error);
      return null;
    }

    return {
      id: data.id,
      city: data.city || 'unknown',
      budget_min: data.budget_min || 0,
      budget_max: data.budget_max || 1000000,
      preferred_property_types: data.preferred_property_types || [],
      preferred_amenities: data.preferred_amenities || [],
      preferred_districts: data.preferred_districts || [],
      property_type_preferences: data.property_type_preferences || [],
    };
  } catch (error) {
    console.error('Exception in getUserProfile:', error);
    return null;
  }
}

/**
 * Fetches all published properties from database
 * Optionally filters by city
 *
 * @param city - Optional city to filter by
 * @param limit - Maximum number of properties to fetch
 * @returns Array of properties
 */
export async function getProperties(
  city?: string,
  limit: number = 500
): Promise<Property[]> {
  try {
    let query = supabase
      .from('properties')
      .select(
        `
        id,
        title,
        city,
        neighborhood,
        price,
        price_unit,
        bedrooms,
        bathrooms,
        area,
        is_verified,
        property_type,
        listing_type,
        amenities,
        view_count,
        images,
        created_at
      `
      )
      .eq('is_published', true)
      .limit(limit);

    if (city) {
      query = query.ilike('city', city);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching properties:', error);
      return [];
    }

    return (data || []).map((prop) => ({
      id: prop.id,
      title: prop.title,
      city: prop.city,
      neighborhood: prop.neighborhood,
      price: prop.price,
      price_unit: prop.price_unit,
      bedrooms: prop.bedrooms,
      bathrooms: prop.bathrooms,
      area: prop.area,
      is_verified: prop.is_verified,
      property_type: prop.property_type,
      listing_type: prop.listing_type,
      amenities: prop.amenities || [],
      view_count: prop.view_count || 0,
      images: prop.images,
    }));
  } catch (error) {
    console.error('Exception in getProperties:', error);
    return [];
  }
}

/**
 * Fetches user's interaction history from database
 *
 * @param userId - User ID to fetch interactions for
 * @param limit - Maximum number of interactions to fetch
 * @returns Array of user interactions
 */
export async function getUserInteractions(
  userId: string,
  limit: number = 1000
): Promise<PropertyInteraction[]> {
  try {
    const { data, error } = await supabase
      .from('user_property_interactions')
      .select(
        `
        user_id,
        property_id,
        interaction_type,
        timestamp,
        weight,
        duration_seconds,
        metadata
      `
      )
      .eq('user_id', userId)
      .order('timestamp', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching user interactions:', error);
      return [];
    }

    return (data || []).map((interaction) => ({
      user_id: interaction.user_id,
      property_id: interaction.property_id,
      interaction_type: interaction.interaction_type as InteractionType,
      timestamp: new Date(interaction.timestamp),
      weight: interaction.weight,
      duration_seconds: interaction.duration_seconds,
      metadata: interaction.metadata,
    }));
  } catch (error) {
    console.error('Exception in getUserInteractions:', error);
    return [];
  }
}

/**
 * Fetches all users' interactions for collaborative filtering
 * Returns interactions from last 90 days for performance
 *
 * @param limit - Maximum number of interactions per user
 * @returns Map of userId to interactions array
 */
export async function getAllUsersInteractions(
  limit: number = 10000
): Promise<Map<string, PropertyInteraction[]>> {
  try {
    // Get interactions from the last 90 days for scalability
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

    const { data, error } = await supabase
      .from('user_property_interactions')
      .select(
        `
        user_id,
        property_id,
        interaction_type,
        timestamp,
        weight,
        duration_seconds,
        metadata
      `
      )
      .gte('timestamp', ninetyDaysAgo.toISOString())
      .order('timestamp', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching all interactions:', error);
      return new Map();
    }

    const interactionMap = new Map<string, PropertyInteraction[]>();

    (data || []).forEach((interaction) => {
      const userId = interaction.user_id;
      if (!interactionMap.has(userId)) {
        interactionMap.set(userId, []);
      }

      interactionMap.get(userId)!.push({
        user_id: interaction.user_id,
        property_id: interaction.property_id,
        interaction_type: interaction.interaction_type as InteractionType,
        timestamp: new Date(interaction.timestamp),
        weight: interaction.weight,
        duration_seconds: interaction.duration_seconds,
        metadata: interaction.metadata,
      });
    });

    return interactionMap;
  } catch (error) {
    console.error('Exception in getAllUsersInteractions:', error);
    return new Map();
  }
}

/**
 * Records a user-property interaction in database
 *
 * @param userId - User ID
 * @param propertyId - Property ID
 * @param interactionType - Type of interaction
 * @param metadata - Optional metadata
 * @param durationSeconds - Optional duration (for views)
 * @returns Success status
 */
export async function recordInteraction(
  userId: string,
  propertyId: string,
  interactionType: InteractionType,
  metadata?: Record<string, any>,
  durationSeconds?: number
): Promise<boolean> {
  try {
    const weight = INTERACTION_WEIGHTS[interactionType] || 1;

    const { error } = await supabase.from('user_property_interactions').insert({
      user_id: userId,
      property_id: propertyId,
      interaction_type: interactionType,
      weight,
      duration_seconds: durationSeconds,
      metadata: metadata || null,
    });

    if (error) {
      console.error('Error recording interaction:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Exception in recordInteraction:', error);
    return false;
  }
}

/**
 * Updates user profile preferences
 * Used when user modifies their preferences
 *
 * @param userId - User ID
 * @param updates - Partial profile updates
 * @returns Success status
 */
export async function updateUserProfile(
  userId: string,
  updates: Partial<UserProfile>
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('profiles')
      .update({
        ...(updates.city && { city: updates.city }),
        ...(updates.budget_min && { budget_min: updates.budget_min }),
        ...(updates.budget_max && { budget_max: updates.budget_max }),
        ...(updates.preferred_property_types && {
          preferred_property_types: updates.preferred_property_types,
        }),
        ...(updates.preferred_amenities && { preferred_amenities: updates.preferred_amenities }),
        ...(updates.preferred_districts && { preferred_districts: updates.preferred_districts }),
      })
      .eq('user_id', userId);

    if (error) {
      console.error('Error updating user profile:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Exception in updateUserProfile:', error);
    return false;
  }
}

/**
 * Gets stats about user interactions
 * Useful for dashboards and analytics
 *
 * @param userId - User ID
 * @returns Interaction statistics
 */
export async function getUserInteractionStats(
  userId: string
): Promise<{
  totalInteractions: number;
  viewCount: number;
  saveCount: number;
  contactCount: number;
}> {
  try {
    const { data, error } = await supabase
      .from('user_property_interactions')
      .select('interaction_type')
      .eq('user_id', userId);

    if (error) {
      console.error('Error fetching interaction stats:', error);
      return {
        totalInteractions: 0,
        viewCount: 0,
        saveCount: 0,
        contactCount: 0,
      };
    }

    const stats = {
      totalInteractions: data?.length || 0,
      viewCount: data?.filter((i) => i.interaction_type === 'view').length || 0,
      saveCount: data?.filter((i) => i.interaction_type === 'save').length || 0,
      contactCount: data?.filter((i) => i.interaction_type === 'contact').length || 0,
    };

    return stats;
  } catch (error) {
    console.error('Exception in getUserInteractionStats:', error);
    return {
      totalInteractions: 0,
      viewCount: 0,
      saveCount: 0,
      contactCount: 0,
    };
  }
}

/**
 * Fetches user's saved properties
 * Alternative to querying interactions directly
 *
 * @param userId - User ID
 * @returns Array of saved property IDs
 */
export async function getUserSavedProperties(userId: string): Promise<string[]> {
  try {
    const { data, error } = await supabase
      .from('property_favorites')
      .select('property_id')
      .eq('user_id', userId);

    if (error) {
      console.error('Error fetching saved properties:', error);
      return [];
    }

    return data?.map((fav) => fav.property_id) || [];
  } catch (error) {
    console.error('Exception in getUserSavedProperties:', error);
    return [];
  }
}

/**
 * Batch record multiple interactions
 * More efficient for recording bulk interactions
 *
 * @param interactions - Array of interactions to record
 * @returns Count of successfully recorded interactions
 */
export async function recordBatchInteractions(
  interactions: Array<{
    userId: string;
    propertyId: string;
    type: InteractionType;
    metadata?: Record<string, any>;
  }>
): Promise<number> {
  try {
    if (interactions.length === 0) return 0;

    const records = interactions.map((int) => ({
      user_id: int.userId,
      property_id: int.propertyId,
      interaction_type: int.type,
      weight: INTERACTION_WEIGHTS[int.type] || 1,
      metadata: int.metadata || null,
    }));

    const { error, data } = await supabase.from('user_property_interactions').insert(records);

    if (error) {
      console.error('Error batch recording interactions:', error);
      return 0;
    }

    return data?.length || records.length;
  } catch (error) {
    console.error('Exception in recordBatchInteractions:', error);
    return 0;
  }
}
