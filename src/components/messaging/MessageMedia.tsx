import { useState } from "react";
import { Play, Pause, Download, FileAudio, File } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";

interface MessageMediaProps {
  type: "image" | "video" | "audio" | "file";
  url: string;
  metadata?: {
    fileName?: string;
    fileSize?: number;
    duration?: number;
  };
}

export const MessageMedia = ({ type, url, metadata }: MessageMediaProps) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [showFullImage, setShowFullImage] = useState(false);

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return "";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  if (type === "image") {
    return (
      <>
        <div 
          className="max-w-[280px] cursor-pointer rounded-lg overflow-hidden"
          onClick={() => setShowFullImage(true)}
        >
          <img 
            src={url} 
            alt="Image" 
            className="w-full h-auto object-cover"
            loading="lazy"
          />
        </div>

        <Dialog open={showFullImage} onOpenChange={setShowFullImage}>
          <DialogContent className="max-w-4xl bg-black/95 border-none p-0">
            <img 
              src={url} 
              alt="Image" 
              className="w-full h-auto max-h-[90vh] object-contain"
            />
          </DialogContent>
        </Dialog>
      </>
    );
  }

  if (type === "video") {
    return (
      <div className="max-w-[280px] rounded-lg overflow-hidden">
        <video 
          src={url} 
          controls 
          className="w-full h-auto"
          preload="metadata"
        />
      </div>
    );
  }

  if (type === "audio") {
    return (
      <div className="flex items-center gap-3 min-w-[200px] p-2">
        <button
          onClick={() => setIsPlaying(!isPlaying)}
          className="w-10 h-10 rounded-full bg-[#00a884] flex items-center justify-center flex-shrink-0"
        >
          {isPlaying ? (
            <Pause className="w-5 h-5 text-white" />
          ) : (
            <Play className="w-5 h-5 text-white ml-0.5" />
          )}
        </button>
        <div className="flex-1">
          <div className="h-2 bg-[#2a3942] rounded-full overflow-hidden">
            <div className="h-full w-1/3 bg-[#00a884]" />
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-xs text-[#8696a0]">
              {formatDuration(metadata?.duration)}
            </span>
          </div>
        </div>
        <audio 
          src={url} 
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          className="hidden"
        />
      </div>
    );
  }

  // File type
  return (
    <a 
      href={url} 
      target="_blank" 
      rel="noopener noreferrer"
      className="flex items-center gap-3 min-w-[200px] p-2 hover:bg-black/10 rounded-lg transition-colors"
    >
      <div className="w-10 h-10 rounded-full bg-[#00a884]/20 flex items-center justify-center flex-shrink-0">
        <File className="w-5 h-5 text-[#00a884]" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-[#e9edef] truncate">
          {metadata?.fileName || "Document"}
        </p>
        <p className="text-xs text-[#8696a0]">
          {formatFileSize(metadata?.fileSize)}
        </p>
      </div>
      <Download className="w-5 h-5 text-[#8696a0]" />
    </a>
  );
};
