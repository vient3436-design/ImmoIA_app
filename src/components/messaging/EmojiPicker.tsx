import { useRef, useEffect } from "react";
import data from "@emoji-mart/data";
import Picker from "@emoji-mart/react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Smile } from "lucide-react";

interface EmojiPickerProps {
  onEmojiSelect: (emoji: string) => void;
}

export const EmojiPicker = ({ onEmojiSelect }: EmojiPickerProps) => {
  const handleSelect = (emoji: any) => {
    onEmojiSelect(emoji.native);
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon" 
          className="text-[#8696a0] hover:bg-[#2a3942] flex-shrink-0"
          type="button"
        >
          <Smile className="h-6 w-6" />
        </Button>
      </PopoverTrigger>
      <PopoverContent 
        className="w-auto p-0 border-[#2a3942] bg-[#202c33]" 
        side="top" 
        align="start"
        sideOffset={10}
      >
        <Picker
          data={data}
          onEmojiSelect={handleSelect}
          theme="dark"
          locale="fr"
          previewPosition="none"
          skinTonePosition="none"
          navPosition="bottom"
          perLine={8}
          emojiSize={24}
          emojiButtonSize={32}
        />
      </PopoverContent>
    </Popover>
  );
};
