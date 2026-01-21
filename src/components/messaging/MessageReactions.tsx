import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Smile, Heart, ThumbsUp, Laugh, Angry, Frown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface Reaction {
  id: string;
  message_id: string;
  user_id: string;
  emoji: string;
  created_at: string;
}

interface MessageReactionsProps {
  messageId: string;
  reactions: Reaction[];
  onReactionChange: () => void;
  isOwnMessage: boolean;
}

const QUICK_REACTIONS = [
  { emoji: "❤️", label: "love" },
  { emoji: "👍", label: "like" },
  { emoji: "😂", label: "laugh" },
  { emoji: "😮", label: "wow" },
  { emoji: "😢", label: "sad" },
  { emoji: "😡", label: "angry" },
];

export const MessageReactions = ({ 
  messageId, 
  reactions, 
  onReactionChange,
  isOwnMessage 
}: MessageReactionsProps) => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const toggleReaction = async (emoji: string) => {
    if (!user || isLoading) return;

    setIsLoading(true);
    try {
      const existingReaction = reactions.find(
        r => r.user_id === user.id && r.emoji === emoji
      );

      if (existingReaction) {
        // Remove reaction
        const { error } = await supabase
          .from("message_reactions")
          .delete()
          .eq("id", existingReaction.id);

        if (error) throw error;
      } else {
        // Add reaction
        const { error } = await supabase
          .from("message_reactions")
          .insert({
            message_id: messageId,
            user_id: user.id,
            emoji
          });

        if (error) throw error;
      }

      onReactionChange();
      setIsOpen(false);
    } catch (error) {
      console.error("Error toggling reaction:", error);
      toast.error("Erreur lors de l'ajout de la réaction");
    } finally {
      setIsLoading(false);
    }
  };

  // Group reactions by emoji
  const groupedReactions = reactions.reduce((acc, reaction) => {
    if (!acc[reaction.emoji]) {
      acc[reaction.emoji] = [];
    }
    acc[reaction.emoji].push(reaction);
    return acc;
  }, {} as Record<string, Reaction[]>);

  const hasUserReacted = (emoji: string) => {
    return reactions.some(r => r.user_id === user?.id && r.emoji === emoji);
  };

  return (
    <div className="flex items-center gap-1">
      {/* Display existing reactions */}
      {Object.entries(groupedReactions).length > 0 && (
        <div className="flex flex-wrap gap-1 mt-1">
          {Object.entries(groupedReactions).map(([emoji, reactionList]) => (
            <motion.button
              key={emoji}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => toggleReaction(emoji)}
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-xs transition-colors ${
                hasUserReacted(emoji)
                  ? "bg-[#00a884]/30 border border-[#00a884]"
                  : "bg-[#2a3942] hover:bg-[#3a4a54]"
              }`}
            >
              <span>{emoji}</span>
              {reactionList.length > 1 && (
                <span className="text-[#8696a0]">{reactionList.length}</span>
              )}
            </motion.button>
          ))}
        </div>
      )}

      {/* Add reaction button */}
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className={`h-6 w-6 rounded-full opacity-0 group-hover:opacity-100 transition-opacity ${
              isOwnMessage ? "text-[#8696a0]" : "text-[#8696a0]"
            } hover:bg-[#2a3942]`}
          >
            <Smile className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent 
          className="w-auto p-1 bg-[#202c33] border-[#2a3942]"
          side={isOwnMessage ? "left" : "right"}
          align="center"
        >
          <div className="flex gap-1">
            {QUICK_REACTIONS.map(({ emoji, label }) => (
              <motion.button
                key={label}
                whileHover={{ scale: 1.2 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => toggleReaction(emoji)}
                disabled={isLoading}
                className={`p-2 rounded-lg transition-colors text-xl ${
                  hasUserReacted(emoji)
                    ? "bg-[#00a884]/30"
                    : "hover:bg-[#2a3942]"
                }`}
              >
                {emoji}
              </motion.button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
};
