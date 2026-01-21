import { useRef, useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, ArrowLeft, User, Home, Phone, Video, MoreVertical, Check, CheckCheck, Mic, X } from "lucide-react";
import { format, isToday, isYesterday } from "date-fns";
import { fr } from "date-fns/locale";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";
import { Conversation, Message, MessageType, MessageMediaMetadata } from "@/hooks/useMessages";
import { EmojiPicker } from "@/components/messaging/EmojiPicker";
import { MediaAttachmentMenu } from "@/components/messaging/MediaAttachmentMenu";
import { MediaPreview } from "@/components/messaging/MediaPreview";
import { MessageMedia } from "@/components/messaging/MessageMedia";
import { MessageReactions } from "@/components/messaging/MessageReactions";
import { VoiceRecorder } from "@/components/messaging/VoiceRecorder";
import { useMediaUpload, MediaType } from "@/hooks/useMediaUpload";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface MessageThreadProps {
  conversation: Conversation;
  messages: Message[];
  onSendMessage: (content: string, options?: { messageType?: MessageType; mediaUrl?: string; mediaMetadata?: MessageMediaMetadata }) => void;
  onBack: () => void;
}

interface PendingMedia {
  file: File;
  type: MediaType;
}

interface Reaction {
  id: string;
  message_id: string;
  user_id: string;
  emoji: string;
  created_at: string;
}

const formatMessageDate = (date: Date) => {
  if (isToday(date)) return "Aujourd'hui";
  if (isYesterday(date)) return "Hier";
  return format(date, "EEEE d MMMM", { locale: fr });
};

export const MessageThread = ({
  conversation,
  messages,
  onSendMessage,
  onBack
}: MessageThreadProps) => {
  const { user } = useAuth();
  const [newMessage, setNewMessage] = useState("");
  const [pendingMedia, setPendingMedia] = useState<PendingMedia | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [reactions, setReactions] = useState<Record<string, Reaction[]>>({});
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  
  const { uploadMedia, uploading, progress } = useMediaUpload();

  // Fetch reactions for all messages
  const fetchReactions = useCallback(async () => {
    if (messages.length === 0) return;
    
    const messageIds = messages.map(m => m.id);
    const { data, error } = await supabase
      .from("message_reactions")
      .select("*")
      .in("message_id", messageIds);
    
    if (!error && data) {
      const grouped = data.reduce((acc, reaction) => {
        if (!acc[reaction.message_id]) {
          acc[reaction.message_id] = [];
        }
        acc[reaction.message_id].push(reaction as Reaction);
        return acc;
      }, {} as Record<string, Reaction[]>);
      setReactions(grouped);
    }
  }, [messages]);

  useEffect(() => {
    fetchReactions();
  }, [fetchReactions]);

  // Subscribe to reaction changes
  useEffect(() => {
    if (messages.length === 0) return;

    const channel = supabase
      .channel("message-reactions")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "message_reactions"
        },
        () => {
          fetchReactions();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [messages, fetchReactions]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
      inputRef.current.style.height = Math.min(inputRef.current.scrollHeight, 120) + "px";
    }
  }, [newMessage]);

  const handleEmojiSelect = (emoji: string) => {
    setNewMessage((prev) => prev + emoji);
    inputRef.current?.focus();
  };

  const handleMediaSelect = (file: File, type: MediaType) => {
    setPendingMedia({ file, type });
  };

  const handleRemovePendingMedia = () => {
    setPendingMedia(null);
  };

  const handleSend = async () => {
    const hasText = newMessage.trim().length > 0;
    const hasMedia = pendingMedia !== null;

    if (!hasText && !hasMedia) return;

    try {
      if (hasMedia && pendingMedia) {
        // Upload media first
        const result = await uploadMedia(pendingMedia.file, pendingMedia.type);
        
        if (result) {
          onSendMessage(newMessage.trim() || getMediaCaption(pendingMedia.type), {
            messageType: pendingMedia.type as MessageType,
            mediaUrl: result.url,
            mediaMetadata: result.metadata as MessageMediaMetadata
          });
        }
      } else {
        // Text-only message
        onSendMessage(newMessage.trim());
      }

      setNewMessage("");
      setPendingMedia(null);
      if (inputRef.current) {
        inputRef.current.style.height = "auto";
      }
    } catch (error) {
      console.error("Error sending message:", error);
      toast.error("Erreur lors de l'envoi du message");
    }
  };

  const getMediaCaption = (type: MediaType): string => {
    switch (type) {
      case "image": return "📷 Photo";
      case "video": return "🎥 Vidéo";
      case "audio": return "🎵 Audio";
      case "file": return "📎 Fichier";
      default: return "";
    }
  };

  const handleVoiceRecordingComplete = async (blob: Blob, duration: number) => {
    try {
      const file = new File([blob], `voice-${Date.now()}.webm`, { type: blob.type });
      const result = await uploadMedia(file, "audio");
      
      if (result) {
        onSendMessage("🎤 Message vocal", {
          messageType: "audio",
          mediaUrl: result.url,
          mediaMetadata: { ...result.metadata, duration } as MessageMediaMetadata
        });
      }
      setIsRecording(false);
    } catch (error) {
      console.error("Error sending voice message:", error);
      toast.error("Erreur lors de l'envoi du message vocal");
      setIsRecording(false);
    }
  };

  const handleCancelRecording = () => {
    setIsRecording(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Group messages by date
  const groupedMessages: { date: string; messages: Message[] }[] = [];
  messages.forEach((message) => {
    const dateKey = format(new Date(message.created_at), "yyyy-MM-dd");
    const lastGroup = groupedMessages[groupedMessages.length - 1];
    
    if (lastGroup && lastGroup.date === dateKey) {
      lastGroup.messages.push(message);
    } else {
      groupedMessages.push({ date: dateKey, messages: [message] });
    }
  });

  return (
    <div className="flex flex-col h-full bg-[#0b141a]">
      {/* Header - WhatsApp style */}
      <div className="flex items-center gap-3 px-4 py-2 bg-[#202c33] border-b border-[#2a3942]">
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
          className="md:hidden text-[#aebac1] hover:bg-[#2a3942]"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>

        <Avatar className="h-10 w-10 ring-0">
          <AvatarImage src={conversation.other_user_profile?.avatar_url || undefined} />
          <AvatarFallback className="bg-[#6b7c85] text-white">
            <User className="h-5 w-5" />
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-[#e9edef] truncate">
            {conversation.other_user_profile?.full_name || "Utilisateur"}
          </h3>
          <Link
            to={`/property/${conversation.property_id}`}
            className="flex items-center gap-1 text-xs text-[#8696a0] hover:text-[#00a884]"
          >
            <Home className="h-3 w-3" />
            {conversation.property?.title || "Voir la propriété"}
          </Link>
        </div>

        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="text-[#aebac1] hover:bg-[#2a3942]">
            <Video className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" className="text-[#aebac1] hover:bg-[#2a3942]">
            <Phone className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" className="text-[#aebac1] hover:bg-[#2a3942]">
            <MoreVertical className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Messages area with WhatsApp wallpaper */}
      <ScrollArea 
        className="flex-1 px-4 py-2"
        ref={scrollRef}
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23182229' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          backgroundColor: "#0b141a"
        }}
      >
        <div className="space-y-2 max-w-3xl mx-auto">
          <AnimatePresence initial={false}>
            {groupedMessages.map((group) => (
              <div key={group.date}>
                {/* Date separator */}
                <div className="flex justify-center my-3">
                  <span className="text-xs text-[#8696a0] bg-[#182229] px-3 py-1.5 rounded-lg shadow-sm">
                    {formatMessageDate(new Date(group.date))}
                  </span>
                </div>

                {/* Messages */}
                {group.messages.map((message, index) => {
                  const isOwn = message.sender_id === user?.id;
                  const showTail = index === 0 || 
                    group.messages[index - 1]?.sender_id !== message.sender_id;
                  const hasMedia = message.message_type !== "text" && message.media_url;

                  return (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-0.5 group`}
                    >
                      {/* Reaction button for received messages (left side) */}
                      {!isOwn && (
                        <div className="flex items-end mr-1">
                          <MessageReactions
                            messageId={message.id}
                            reactions={reactions[message.id] || []}
                            onReactionChange={fetchReactions}
                            isOwnMessage={isOwn}
                          />
                        </div>
                      )}

                      <div className="flex flex-col">
                        <div
                          className={`relative max-w-[85%] sm:max-w-[65%] shadow-sm ${
                            hasMedia ? "overflow-hidden" : "px-3 py-1.5"
                          } ${
                            isOwn
                              ? "bg-[#005c4b] rounded-lg" + (showTail ? " rounded-tr-none" : "")
                              : "bg-[#202c33] rounded-lg" + (showTail ? " rounded-tl-none" : "")
                          }`}
                        >
                          {/* Tail */}
                          {showTail && (
                            <div 
                              className={`absolute top-0 w-3 h-3 ${
                                isOwn 
                                  ? "-right-2 bg-[#005c4b]" 
                                  : "-left-2 bg-[#202c33]"
                              }`}
                              style={{
                                clipPath: isOwn 
                                  ? "polygon(0 0, 100% 0, 0 100%)"
                                  : "polygon(0 0, 100% 0, 100% 100%)"
                              }}
                            />
                          )}

                          {/* Media content */}
                          {hasMedia && message.media_url && (
                            <MessageMedia
                              type={message.message_type as "image" | "video" | "audio" | "file"}
                              url={message.media_url}
                              metadata={message.media_metadata as Record<string, unknown> | undefined}
                            />
                          )}

                          {/* Text content */}
                          {message.content && (
                            <p className={`text-sm text-[#e9edef] whitespace-pre-wrap break-words ${hasMedia ? "px-3 pt-1" : ""}`}>
                              {message.content}
                            </p>
                          )}
                          
                          <div className={`flex items-center justify-end gap-1 -mb-0.5 mt-0.5 ${hasMedia ? "px-3 pb-1.5" : ""}`}>
                            <span className="text-[10px] text-[#8696a0]">
                              {format(new Date(message.created_at), "HH:mm")}
                            </span>
                            {isOwn && (
                              message.is_read ? (
                                <CheckCheck className="w-4 h-4 text-[#53bdeb]" />
                              ) : (
                                <Check className="w-4 h-4 text-[#8696a0]" />
                              )
                            )}
                          </div>
                        </div>

                        {/* Display reactions below message */}
                        {(reactions[message.id]?.length || 0) > 0 && (
                          <div className={`flex ${isOwn ? "justify-end" : "justify-start"} mt-0.5`}>
                            <MessageReactions
                              messageId={message.id}
                              reactions={reactions[message.id] || []}
                              onReactionChange={fetchReactions}
                              isOwnMessage={isOwn}
                            />
                          </div>
                        )}
                      </div>

                      {/* Reaction button for sent messages (right side) */}
                      {isOwn && (
                        <div className="flex items-end ml-1">
                          <MessageReactions
                            messageId={message.id}
                            reactions={reactions[message.id] || []}
                            onReactionChange={fetchReactions}
                            isOwnMessage={isOwn}
                          />
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            ))}
          </AnimatePresence>

          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center py-12">
              <div className="w-20 h-20 rounded-full bg-[#00a884]/20 flex items-center justify-center mb-4">
                <Send className="w-8 h-8 text-[#00a884]" />
              </div>
              <p className="text-[#8696a0]">
                Démarrez la conversation en envoyant un message
              </p>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Media preview area */}
      <AnimatePresence>
        {pendingMedia && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="px-4 py-2 bg-[#182229] border-t border-[#2a3942]"
          >
            <div className="max-w-3xl mx-auto">
              <MediaPreview
                file={pendingMedia.file}
                type={pendingMedia.type}
                onRemove={handleRemovePendingMedia}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upload progress */}
      {uploading && (
        <div className="px-4 py-2 bg-[#182229] border-t border-[#2a3942]">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center gap-3">
              <div className="flex-1 h-1 bg-[#2a3942] rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-[#00a884]"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                />
              </div>
              <span className="text-xs text-[#8696a0]">{progress}%</span>
            </div>
          </div>
        </div>
      )}

      {/* Input area - WhatsApp style */}
      <div className="px-4 py-3 bg-[#202c33] border-t border-[#2a3942]">
        <div className="max-w-3xl mx-auto">
          <AnimatePresence mode="wait">
            {isRecording ? (
              <VoiceRecorder
                onRecordingComplete={handleVoiceRecordingComplete}
                onCancel={handleCancelRecording}
              />
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-end gap-2"
              >
                <EmojiPicker onEmojiSelect={handleEmojiSelect} />
                
                <MediaAttachmentMenu onFileSelect={handleMediaSelect} />

                <div className="flex-1 bg-[#2a3942] rounded-xl px-4 py-2">
                  <textarea
                    ref={inputRef}
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={handleKeyPress}
                    placeholder="Tapez un message"
                    rows={1}
                    className="w-full bg-transparent text-[#e9edef] placeholder-[#8696a0] resize-none focus:outline-none text-sm"
                    style={{ maxHeight: "120px" }}
                  />
                </div>

                {(newMessage.trim() || pendingMedia) ? (
                  <Button
                    onClick={handleSend}
                    size="icon"
                    disabled={uploading}
                    className="bg-[#00a884] hover:bg-[#00a884]/90 text-white rounded-full flex-shrink-0 disabled:opacity-50"
                  >
                    <Send className="h-5 w-5" />
                  </Button>
                ) : (
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => setIsRecording(true)}
                    className="text-[#8696a0] hover:bg-[#2a3942] flex-shrink-0"
                  >
                    <Mic className="h-6 w-6" />
                  </Button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};