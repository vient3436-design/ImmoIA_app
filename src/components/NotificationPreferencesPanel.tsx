import { useNotificationPreferences } from "@/hooks/useNotificationPreferences";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Bell, Mail, MessageSquare, Smartphone, Moon, Clock, TrendingUp, Heart, Megaphone } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

export const NotificationPreferencesPanel = () => {
  const { preferences, loading, saving, updatePreferences, togglePreference } = useNotificationPreferences();
  const { language } = useLanguage();

  const t = {
    title: language === "fr" ? "Préférences de notifications" : "Notification Preferences",
    description: language === "fr" 
      ? "Gérez comment et quand vous recevez des notifications" 
      : "Manage how and when you receive notifications",
    email: language === "fr" ? "Notifications Email" : "Email Notifications",
    emailDesc: language === "fr" ? "Recevez des emails pour les événements importants" : "Receive emails for important events",
    push: language === "fr" ? "Notifications Push" : "Push Notifications",
    pushDesc: language === "fr" ? "Notifications dans l'application (bientôt disponible)" : "In-app notifications (coming soon)",
    sms: language === "fr" ? "Notifications SMS" : "SMS Notifications",
    smsDesc: language === "fr" ? "Recevez des SMS pour les événements urgents" : "Receive SMS for urgent events",
    quietHours: language === "fr" ? "Heures calmes" : "Quiet Hours",
    quietHoursDesc: language === "fr" ? "Suspendez les notifications pendant certaines heures" : "Pause notifications during certain hours",
    newMessage: language === "fr" ? "Nouveaux messages" : "New messages",
    newInquiry: language === "fr" ? "Nouvelles demandes" : "New inquiries",
    propertyViews: language === "fr" ? "Vues sur mes annonces" : "Views on my listings",
    recommendations: language === "fr" ? "Recommandations" : "Recommendations",
    marketing: language === "fr" ? "Actualités et promotions" : "News and promotions",
    weeklyDigest: language === "fr" ? "Résumé hebdomadaire" : "Weekly digest",
    urgentOnly: language === "fr" ? "Messages urgents uniquement" : "Urgent messages only",
    from: language === "fr" ? "De" : "From",
    to: language === "fr" ? "À" : "To",
    digestFrequency: language === "fr" ? "Fréquence du résumé" : "Digest frequency",
    daily: language === "fr" ? "Quotidien" : "Daily",
    weekly: language === "fr" ? "Hebdomadaire" : "Weekly",
    monthly: language === "fr" ? "Mensuel" : "Monthly",
    never: language === "fr" ? "Jamais" : "Never",
    comingSoon: language === "fr" ? "Bientôt disponible" : "Coming soon",
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!preferences) {
    return null;
  }

  const NotificationRow = ({ 
    icon: Icon, 
    label, 
    prefKey, 
    disabled = false 
  }: { 
    icon: any; 
    label: string; 
    prefKey: keyof typeof preferences;
    disabled?: boolean;
  }) => (
    <div className="flex items-center justify-between py-3">
      <div className="flex items-center gap-3">
        <Icon className="h-4 w-4 text-muted-foreground" />
        <Label htmlFor={prefKey} className={disabled ? "text-muted-foreground" : ""}>
          {label}
        </Label>
      </div>
      <Switch
        id={prefKey}
        checked={preferences[prefKey] as boolean}
        onCheckedChange={() => togglePreference(prefKey)}
        disabled={saving || disabled}
      />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Email Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            {t.email}
          </CardTitle>
          <CardDescription>{t.emailDesc}</CardDescription>
        </CardHeader>
        <CardContent className="divide-y">
          <NotificationRow icon={MessageSquare} label={t.newMessage} prefKey="email_new_message" />
          <NotificationRow icon={Bell} label={t.newInquiry} prefKey="email_new_inquiry" />
          <NotificationRow icon={TrendingUp} label={t.propertyViews} prefKey="email_property_views" />
          <NotificationRow icon={Heart} label={t.recommendations} prefKey="email_recommendations" />
          <NotificationRow icon={Megaphone} label={t.marketing} prefKey="email_marketing" />
          
          <div className="pt-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <Label>{t.weeklyDigest}</Label>
              </div>
              <Select
                value={preferences.digest_frequency}
                onValueChange={(value) => updatePreferences({ digest_frequency: value as any })}
                disabled={saving}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">{t.daily}</SelectItem>
                  <SelectItem value="weekly">{t.weekly}</SelectItem>
                  <SelectItem value="monthly">{t.monthly}</SelectItem>
                  <SelectItem value="never">{t.never}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Push Notifications - Coming Soon */}
      <Card className="opacity-60">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            {t.push}
            <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full ml-2">
              {t.comingSoon}
            </span>
          </CardTitle>
          <CardDescription>{t.pushDesc}</CardDescription>
        </CardHeader>
        <CardContent className="divide-y">
          <NotificationRow icon={MessageSquare} label={t.newMessage} prefKey="push_new_message" disabled />
          <NotificationRow icon={Bell} label={t.newInquiry} prefKey="push_new_inquiry" disabled />
          <NotificationRow icon={TrendingUp} label={t.propertyViews} prefKey="push_property_views" disabled />
          <NotificationRow icon={Heart} label={t.recommendations} prefKey="push_recommendations" disabled />
        </CardContent>
      </Card>

      {/* SMS Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smartphone className="h-5 w-5" />
            {t.sms}
          </CardTitle>
          <CardDescription>{t.smsDesc}</CardDescription>
        </CardHeader>
        <CardContent className="divide-y">
          <NotificationRow icon={MessageSquare} label={t.newMessage} prefKey="sms_new_message" />
          <NotificationRow icon={Bell} label={t.newInquiry} prefKey="sms_new_inquiry" />
          <NotificationRow icon={Bell} label={t.urgentOnly} prefKey="sms_urgent_only" />
        </CardContent>
      </Card>

      {/* Quiet Hours */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Moon className="h-5 w-5" />
            {t.quietHours}
          </CardTitle>
          <CardDescription>{t.quietHoursDesc}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between mb-4">
            <Label htmlFor="quiet_hours_enabled">{t.quietHours}</Label>
            <Switch
              id="quiet_hours_enabled"
              checked={preferences.quiet_hours_enabled}
              onCheckedChange={() => togglePreference("quiet_hours_enabled")}
              disabled={saving}
            />
          </div>
          
          {preferences.quiet_hours_enabled && (
            <div className="flex items-center gap-4 mt-4">
              <div className="flex items-center gap-2">
                <Label htmlFor="quiet_start" className="text-sm text-muted-foreground">
                  {t.from}
                </Label>
                <Input
                  id="quiet_start"
                  type="time"
                  value={preferences.quiet_hours_start}
                  onChange={(e) => updatePreferences({ quiet_hours_start: e.target.value })}
                  className="w-28"
                  disabled={saving}
                />
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="quiet_end" className="text-sm text-muted-foreground">
                  {t.to}
                </Label>
                <Input
                  id="quiet_end"
                  type="time"
                  value={preferences.quiet_hours_end}
                  onChange={(e) => updatePreferences({ quiet_hours_end: e.target.value })}
                  className="w-28"
                  disabled={saving}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
