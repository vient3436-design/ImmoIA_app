import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { Json } from "@/integrations/supabase/types";

export type MessageType = "text" | "image" | "video" | "audio" | "file";

export interface MessageMediaMetadata {
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  duration?: number;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
  message_type: MessageType;
  media_url: string | null;
  media_metadata: MessageMediaMetadata;
}

export interface Conversation {
  id: string;
  property_id: string;
  tenant_id: string;
  owner_id: string;
  last_message_at: string;
  created_at: string;
  other_user_id?: string;
  property?: {
    title: string;
    images: string[] | null;
  };
  other_user_profile?: {
    full_name: string | null;
    avatar_url: string | null;
  };
  last_message?: Message;
  unread_count?: number;
}

export const useMessages = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { showNotification, requestPermission, permission } = usePushNotifications();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  // Request notification permission on mount
  useEffect(() => {
    if (user && permission === "default") {
      requestPermission();
    }
  }, [user, permission, requestPermission]);

  // Fetch all conversations
  const fetchConversations = useCallback(async () => {
    if (!user) return;

    try {
      const { data: convos, error } = await supabase
        .from("conversations")
        .select(`
          *,
          property:properties(title, images)
        `)
        .or(`tenant_id.eq.${user.id},owner_id.eq.${user.id}`)
        .order("last_message_at", { ascending: false });

      if (error) throw error;

      // Fetch other user profiles and last messages
      const enrichedConvos = await Promise.all(
        (convos || []).map(async (convo) => {
          const otherUserId = convo.tenant_id === user.id ? convo.owner_id : convo.tenant_id;
          
          const [profileResult, messageResult, unreadResult] = await Promise.all([
            supabase.from("profiles").select("full_name, avatar_url").eq("user_id", otherUserId).single(),
            supabase.from("messages").select("*").eq("conversation_id", convo.id).order("created_at", { ascending: false }).limit(1),
            supabase.from("messages").select("id", { count: "exact" }).eq("conversation_id", convo.id).eq("is_read", false).neq("sender_id", user.id)
          ]);

          const lastMsg = messageResult.data?.[0];
          const formattedLastMessage: Message | undefined = lastMsg ? {
            ...lastMsg,
            is_read: lastMsg.is_read ?? false,
            message_type: (lastMsg.message_type || "text") as MessageType,
            media_url: lastMsg.media_url || null,
            media_metadata: (lastMsg.media_metadata || {}) as MessageMediaMetadata,
          } : undefined;

          return {
            ...convo,
            other_user_id: otherUserId,
            other_user_profile: profileResult.data,
            last_message: formattedLastMessage,
            unread_count: unreadResult.count || 0
          } as Conversation;
        })
      );

      setConversations(enrichedConvos);
      
      // Calculate total unread
      const totalUnread = enrichedConvos.reduce((acc, c) => acc + (c.unread_count || 0), 0);
      setUnreadCount(totalUnread);
    } catch (error) {
      console.error("Error fetching conversations:", error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Fetch messages for a conversation
  const fetchMessages = useCallback(async (conversationId: string) => {
    try {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });

      if (error) throw error;
      
      const formattedMessages: Message[] = (data || []).map(msg => ({
        ...msg,
        is_read: msg.is_read ?? false,
        message_type: (msg.message_type || "text") as MessageType,
        media_url: msg.media_url || null,
        media_metadata: (msg.media_metadata || {}) as MessageMediaMetadata,
      }));
      
      setMessages(formattedMessages);

      // Mark messages as read
      if (user) {
        await supabase
          .from("messages")
          .update({ is_read: true })
          .eq("conversation_id", conversationId)
          .neq("sender_id", user.id);
      }
    } catch (error) {
      console.error("Error fetching messages:", error);
    }
  }, [user]);

  // Send a message
  const sendMessage = async (
    content: string,
    options?: {
      messageType?: MessageType;
      mediaUrl?: string;
      mediaMetadata?: MessageMediaMetadata;
    }
  ) => {
    if (!user || !activeConversation) return;

    try {
      const { error } = await supabase.from("messages").insert([{
        conversation_id: activeConversation.id,
        sender_id: user.id,
        content,
        message_type: options?.messageType || "text",
        media_url: options?.mediaUrl || null,
        media_metadata: (options?.mediaMetadata || {}) as Json,
      }]);

      if (error) throw error;

      // Send email notification to the recipient
      const recipientId = activeConversation.tenant_id === user.id 
        ? activeConversation.owner_id 
        : activeConversation.tenant_id;

      // Get sender profile
      const { data: senderProfile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("user_id", user.id)
        .single();

      // Trigger email notification via edge function
      try {
        await supabase.functions.invoke("send-notification-email", {
          body: {
            type: "new_message",
            recipientId,
            senderName: senderProfile?.full_name || "Un utilisateur",
            propertyTitle: activeConversation.property?.title || "Propriété",
            messagePreview: content
          }
        });
      } catch (emailError) {
        console.log("Email notification skipped:", emailError);
      }
    } catch (error) {
      console.error("Error sending message:", error);
      toast({
        title: "Erreur",
        description: "Impossible d'envoyer le message",
        variant: "destructive"
      });
    }
  };

  // Start or get conversation
  const startConversation = async (propertyId: string, ownerId: string) => {
    if (!user) return null;

    try {
      // Check if conversation exists
      const { data: existing } = await supabase
        .from("conversations")
        .select("*")
        .eq("property_id", propertyId)
        .eq("tenant_id", user.id)
        .eq("owner_id", ownerId)
        .single();

      if (existing) return existing;

      // Create new conversation
      const { data: newConvo, error } = await supabase
        .from("conversations")
        .insert({
          property_id: propertyId,
          tenant_id: user.id,
          owner_id: ownerId
        })
        .select()
        .single();

      if (error) throw error;
      return newConvo;
    } catch (error) {
      console.error("Error starting conversation:", error);
      return null;
    }
  };

  // Real-time subscription
  useEffect(() => {
    if (!user) return;

    fetchConversations();

    const channel = supabase
      .channel("messages-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages"
        },
        async (payload) => {
          const newMessage = payload.new as Message;
          
          // Update messages if viewing this conversation
          if (activeConversation?.id === newMessage.conversation_id) {
            setMessages(prev => [...prev, newMessage]);
            
            // Mark as read if not sender
            if (newMessage.sender_id !== user.id) {
              supabase
                .from("messages")
                .update({ is_read: true })
                .eq("id", newMessage.id);
            }
          } else if (newMessage.sender_id !== user.id) {
            // Get sender info for notification
            const { data: senderProfile } = await supabase
              .from("profiles")
              .select("full_name")
              .eq("user_id", newMessage.sender_id)
              .single();

            const senderName = senderProfile?.full_name || "Un utilisateur";
            const messagePreview = newMessage.content.length > 50 
              ? newMessage.content.slice(0, 50) + "..." 
              : newMessage.content;

            // Show push notification if document is not visible
            if (document.visibilityState !== "visible") {
              showNotification(`Message de ${senderName}`, {
                body: messagePreview,
                silent: false
              });
            }

            // Show in-app toast
            toast({
              title: `Nouveau message de ${senderName}`,
              description: messagePreview
            });
          }

          // Refresh conversations list
          fetchConversations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, activeConversation, fetchConversations, toast, showNotification]);

  // Fetch messages when active conversation changes
  useEffect(() => {
    if (activeConversation) {
      fetchMessages(activeConversation.id);
    }
  }, [activeConversation, fetchMessages]);

  return {
    conversations,
    messages,
    activeConversation,
    setActiveConversation,
    sendMessage,
    startConversation,
    loading,
    unreadCount,
    refreshConversations: fetchConversations
  };
};
