import { useRef } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Paperclip, Image, Video, FileAudio, File, Camera } from "lucide-react";
import { motion } from "framer-motion";

interface MediaAttachmentMenuProps {
  onFileSelect: (file: File, type: "image" | "video" | "audio" | "file") => void;
  disabled?: boolean;
}

export const MediaAttachmentMenu = ({ onFileSelect, disabled }: MediaAttachmentMenuProps) => {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (type: "image" | "video" | "audio" | "file") => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelect(file, type);
    }
    e.target.value = "";
  };

  const menuItems = [
    {
      icon: Image,
      label: "Photo",
      color: "#53bdeb",
      onClick: () => imageInputRef.current?.click(),
    },
    {
      icon: Video,
      label: "Vidéo",
      color: "#ff6b6b",
      onClick: () => videoInputRef.current?.click(),
    },
    {
      icon: FileAudio,
      label: "Audio",
      color: "#feca57",
      onClick: () => audioInputRef.current?.click(),
    },
    {
      icon: File,
      label: "Document",
      color: "#00a884",
      onClick: () => fileInputRef.current?.click(),
    },
  ];

  return (
    <>
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange("image")}
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={handleFileChange("video")}
      />
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={handleFileChange("audio")}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="*/*"
        className="hidden"
        onChange={handleFileChange("file")}
      />

      <Popover>
        <PopoverTrigger asChild>
          <Button 
            variant="ghost" 
            size="icon" 
            className="text-[#8696a0] hover:bg-[#2a3942] flex-shrink-0"
            type="button"
            disabled={disabled}
          >
            <Paperclip className="h-6 w-6" />
          </Button>
        </PopoverTrigger>
        <PopoverContent 
          className="w-auto p-3 border-[#2a3942] bg-[#202c33]" 
          side="top" 
          align="start"
          sideOffset={10}
        >
          <div className="flex gap-4">
            {menuItems.map((item, index) => (
              <motion.button
                key={item.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={item.onClick}
                className="flex flex-col items-center gap-2 p-2 rounded-lg hover:bg-[#2a3942] transition-colors"
              >
                <div 
                  className="w-12 h-12 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: item.color }}
                >
                  <item.icon className="w-6 h-6 text-white" />
                </div>
                <span className="text-xs text-[#8696a0]">{item.label}</span>
              </motion.button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </>
  );
};
