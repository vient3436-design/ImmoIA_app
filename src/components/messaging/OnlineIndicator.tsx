import { cn } from "@/lib/utils";

interface OnlineIndicatorProps {
  isOnline: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export const OnlineIndicator = ({ 
  isOnline, 
  size = "md",
  className 
}: OnlineIndicatorProps) => {
  const sizeClasses = {
    sm: "w-2 h-2",
    md: "w-3 h-3",
    lg: "w-4 h-4"
  };

  return (
    <span
      className={cn(
        "rounded-full border-2 border-[#111b21]",
        sizeClasses[size],
        isOnline 
          ? "bg-[#00a884] animate-pulse" 
          : "bg-[#8696a0]",
        className
      )}
      title={isOnline ? "En ligne" : "Hors ligne"}
    />
  );
};
