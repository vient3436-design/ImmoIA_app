import { X, Image, Video, FileAudio, File } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

interface MediaPreviewProps {
  file: File;
  type: "image" | "video" | "audio" | "file";
  onRemove: () => void;
}

export const MediaPreview = ({ file, type, onRemove }: MediaPreviewProps) => {
  const previewUrl = type === "image" || type === "video" 
    ? URL.createObjectURL(file) 
    : null;

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getIcon = () => {
    switch (type) {
      case "image": return Image;
      case "video": return Video;
      case "audio": return FileAudio;
      default: return File;
    }
  };

  const Icon = getIcon();

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="relative bg-[#182229] rounded-lg overflow-hidden"
    >
      {type === "image" && previewUrl && (
        <div className="w-32 h-32 relative">
          <img 
            src={previewUrl} 
            alt="Preview" 
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {type === "video" && previewUrl && (
        <div className="w-32 h-32 relative">
          <video 
            src={previewUrl} 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
            <Video className="w-8 h-8 text-white" />
          </div>
        </div>
      )}

      {(type === "audio" || type === "file") && (
        <div className="w-48 p-3 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#00a884]/20 flex items-center justify-center flex-shrink-0">
            <Icon className="w-5 h-5 text-[#00a884]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-[#e9edef] truncate">{file.name}</p>
            <p className="text-xs text-[#8696a0]">{formatFileSize(file.size)}</p>
          </div>
        </div>
      )}

      <Button
        variant="ghost"
        size="icon"
        onClick={onRemove}
        className="absolute top-1 right-1 h-6 w-6 bg-black/50 hover:bg-black/70 text-white rounded-full"
      >
        <X className="h-4 w-4" />
      </Button>
    </motion.div>
  );
};
