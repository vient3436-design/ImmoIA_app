import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

export type MediaType = "image" | "video" | "audio" | "file";

export interface UploadedMedia {
  url: string;
  type: MediaType;
  metadata: {
    fileName: string;
    fileSize: number;
    mimeType: string;
  };
}

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

export const useMediaUpload = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const validateFile = (file: File, type: MediaType): boolean => {
    if (file.size > MAX_FILE_SIZE) {
      toast({
        title: "Fichier trop volumineux",
        description: "La taille maximale est de 50 MB",
        variant: "destructive",
      });
      return false;
    }

    const validTypes: Record<MediaType, string[]> = {
      image: ["image/jpeg", "image/png", "image/gif", "image/webp"],
      video: ["video/mp4", "video/webm", "video/quicktime"],
      audio: ["audio/mpeg", "audio/wav", "audio/ogg", "audio/mp4"],
      file: [], // Accept all file types
    };

    if (type !== "file" && !validTypes[type].includes(file.type)) {
      toast({
        title: "Type de fichier non supporté",
        description: `Veuillez sélectionner un fichier ${type} valide`,
        variant: "destructive",
      });
      return false;
    }

    return true;
  };

  const uploadMedia = async (file: File, type: MediaType): Promise<UploadedMedia | null> => {
    if (!user) {
      toast({
        title: "Non connecté",
        description: "Veuillez vous connecter pour envoyer des fichiers",
        variant: "destructive",
      });
      return null;
    }

    if (!validateFile(file, type)) {
      return null;
    }

    setUploading(true);
    setProgress(0);

    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${user.id}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("message-attachments")
        .upload(fileName, file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }

      setProgress(100);

      const { data } = supabase.storage
        .from("message-attachments")
        .getPublicUrl(fileName);

      return {
        url: data.publicUrl,
        type,
        metadata: {
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type,
        },
      };
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Erreur d'envoi",
        description: "Impossible d'envoyer le fichier",
        variant: "destructive",
      });
      return null;
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  return {
    uploadMedia,
    uploading,
    progress,
  };
};
