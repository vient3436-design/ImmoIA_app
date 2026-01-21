import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, Search, Sparkles, X, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useMessages } from "@/hooks/useMessages";
import { Badge } from "@/components/ui/badge";

const FloatingActionButtons = () => {
  const [isExpanded, setIsExpanded] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { unreadCount } = useMessages();

  // Don't show on messages, search, or assistant pages
  const hiddenPaths = ["/messages", "/search", "/assistant"];
  if (hiddenPaths.includes(location.pathname)) {
    return null;
  }

  const actions = [
    {
      icon: Sparkles,
      label: "Assistant IA",
      path: "/assistant",
      color: "bg-gradient-to-r from-purple-500 to-pink-500",
      requiresAuth: false,
    },
    {
      icon: MessageCircle,
      label: "Messages",
      path: "/messages",
      color: "bg-[#00a884]",
      requiresAuth: true,
      badge: unreadCount,
    },
    {
      icon: Search,
      label: "Recherche",
      path: "/search",
      color: "bg-blue-500",
      requiresAuth: false,
    },
  ];

  const filteredActions = actions.filter(a => !a.requiresAuth || user);

  const handleAction = (path: string) => {
    navigate(path);
    setIsExpanded(false);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col-reverse items-end gap-3">
      {/* Action buttons */}
      <AnimatePresence>
        {isExpanded && (
          <>
            {filteredActions.map((action, index) => (
              <motion.div
                key={action.path}
                initial={{ opacity: 0, scale: 0.3, y: 20 }}
                animate={{ 
                  opacity: 1, 
                  scale: 1, 
                  y: 0,
                  transition: { delay: index * 0.05 }
                }}
                exit={{ 
                  opacity: 0, 
                  scale: 0.3, 
                  y: 20,
                  transition: { delay: (filteredActions.length - index) * 0.03 }
                }}
                className="flex items-center gap-3"
              >
                <motion.span
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0, transition: { delay: index * 0.05 + 0.1 } }}
                  exit={{ opacity: 0, x: 10 }}
                  className="text-sm font-medium text-foreground bg-background/90 backdrop-blur-sm px-3 py-1.5 rounded-lg shadow-lg border border-border"
                >
                  {action.label}
                </motion.span>
                <Button
                  onClick={() => handleAction(action.path)}
                  size="icon"
                  className={`h-12 w-12 rounded-full shadow-lg ${action.color} hover:opacity-90 relative`}
                >
                  <action.icon className="h-5 w-5 text-white" />
                  {action.badge && action.badge > 0 && (
                    <Badge 
                      className="absolute -top-1 -right-1 h-5 min-w-5 flex items-center justify-center p-0 bg-red-500 text-white text-xs"
                    >
                      {action.badge > 99 ? "99+" : action.badge}
                    </Badge>
                  )}
                </Button>
              </motion.div>
            ))}
          </>
        )}
      </AnimatePresence>

      {/* Main toggle button */}
      <motion.div
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        <Button
          onClick={() => setIsExpanded(!isExpanded)}
          size="icon"
          className={`h-14 w-14 rounded-full shadow-xl transition-colors ${
            isExpanded 
              ? "bg-muted hover:bg-muted/80" 
              : "bg-primary hover:bg-primary/90"
          }`}
        >
          <motion.div
            animate={{ rotate: isExpanded ? 45 : 0 }}
            transition={{ duration: 0.2 }}
          >
            {isExpanded ? (
              <X className="h-6 w-6" />
            ) : (
              <Plus className="h-6 w-6" />
            )}
          </motion.div>
          
          {/* Unread badge on main button when collapsed */}
          {!isExpanded && unreadCount > 0 && (
            <Badge 
              className="absolute -top-1 -right-1 h-5 min-w-5 flex items-center justify-center p-0 bg-red-500 text-white text-xs"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </Badge>
          )}
        </Button>
      </motion.div>
    </div>
  );
};

export default FloatingActionButtons;
