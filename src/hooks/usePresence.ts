import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { RealtimeChannel } from "@supabase/supabase-js";

interface PresenceState {
  [key: string]: {
    user_id: string;
    online_at: string;
    status: "online" | "away";
  }[];
}

export const usePresence = () => {
  const { user } = useAuth();
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const [channel, setChannel] = useState<RealtimeChannel | null>(null);

  // Track user presence
  const trackPresence = useCallback(async (presenceChannel: RealtimeChannel) => {
    if (!user) return;

    const userStatus = {
      user_id: user.id,
      online_at: new Date().toISOString(),
      status: "online" as const
    };

    await presenceChannel.track(userStatus);
  }, [user]);

  // Initialize presence channel
  useEffect(() => {
    if (!user) return;

    const presenceChannel = supabase.channel("presence-global", {
      config: {
        presence: {
          key: user.id
        }
      }
    });

    presenceChannel
      .on("presence", { event: "sync" }, () => {
        const newState = presenceChannel.presenceState() as PresenceState;
        const onlineUserIds = new Set<string>();
        
        Object.values(newState).forEach((presences) => {
          presences.forEach((presence) => {
            if (presence.user_id) {
              onlineUserIds.add(presence.user_id);
            }
          });
        });
        
        setOnlineUsers(onlineUserIds);
      })
      .on("presence", { event: "join" }, ({ key, newPresences }) => {
        console.log("User joined:", key, newPresences);
        setOnlineUsers((prev) => {
          const next = new Set(prev);
          newPresences.forEach((p) => {
            const presence = p as unknown as { user_id?: string };
            if (presence.user_id) next.add(presence.user_id);
          });
          return next;
        });
      })
      .on("presence", { event: "leave" }, ({ key, leftPresences }) => {
        console.log("User left:", key, leftPresences);
        setOnlineUsers((prev) => {
          const next = new Set(prev);
          leftPresences.forEach((p) => {
            const presence = p as unknown as { user_id?: string };
            if (presence.user_id) next.delete(presence.user_id);
          });
          return next;
        });
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await trackPresence(presenceChannel);
        }
      });

    setChannel(presenceChannel);

    // Handle visibility change
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        trackPresence(presenceChannel);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Heartbeat to keep presence alive
    const heartbeat = setInterval(() => {
      if (document.visibilityState === "visible") {
        trackPresence(presenceChannel);
      }
    }, 30000);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearInterval(heartbeat);
      supabase.removeChannel(presenceChannel);
    };
  }, [user, trackPresence]);

  const isUserOnline = useCallback((userId: string) => {
    return onlineUsers.has(userId);
  }, [onlineUsers]);

  return {
    onlineUsers,
    isUserOnline,
    channel
  };
};
