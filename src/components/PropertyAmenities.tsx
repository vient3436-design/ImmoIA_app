import { 
  Wifi, 
  Car, 
  Shield, 
  Droplets, 
  Zap,
  Wind,
  Tv,
  UtensilsCrossed,
  WashingMachine,
  Dumbbell,
  Trees,
  Waves,
  PawPrint,
  Cigarette,
  Users,
  Baby,
  Accessibility,
  Sparkles,
  LucideIcon
} from "lucide-react";

interface PropertyAmenitiesProps {
  amenities: string[];
}

const amenityIcons: Record<string, { icon: LucideIcon; label: string }> = {
  wifi: { icon: Wifi, label: "Wi-Fi" },
  parking: { icon: Car, label: "Parking" },
  security: { icon: Shield, label: "Sécurité 24h" },
  water: { icon: Droplets, label: "Eau courante" },
  electricity: { icon: Zap, label: "Électricité" },
  ac: { icon: Wind, label: "Climatisation" },
  tv: { icon: Tv, label: "Télévision" },
  kitchen: { icon: UtensilsCrossed, label: "Cuisine équipée" },
  laundry: { icon: WashingMachine, label: "Machine à laver" },
  gym: { icon: Dumbbell, label: "Salle de sport" },
  garden: { icon: Trees, label: "Jardin" },
  pool: { icon: Waves, label: "Piscine" },
  pets: { icon: PawPrint, label: "Animaux acceptés" },
  smoking: { icon: Cigarette, label: "Fumeurs acceptés" },
  family: { icon: Users, label: "Idéal familles" },
  baby: { icon: Baby, label: "Équipement bébé" },
  accessible: { icon: Accessibility, label: "Accessible PMR" },
  cleaning: { icon: Sparkles, label: "Ménage inclus" },
};

const PropertyAmenities = ({ amenities }: PropertyAmenitiesProps) => {
  if (!amenities || amenities.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-foreground">Équipements & commodités</h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {amenities.map((amenity) => {
          const amenityData = amenityIcons[amenity.toLowerCase()];
          const Icon = amenityData?.icon || Sparkles;
          const label = amenityData?.label || amenity;

          return (
            <div
              key={amenity}
              className="flex items-center gap-3 p-3 rounded-xl bg-secondary/50 border border-border"
            >
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5 text-primary" />
              </div>
              <span className="text-sm font-medium text-foreground">{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PropertyAmenities;
