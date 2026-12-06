import {
  Baby,
  BellRing,
  Bike,
  CircleDot,
  Cog,
  HardHat,
  Lightbulb,
  Lock,
  Package,
  ShoppingBasket,
  Wrench,
  type LucideIcon,
} from "lucide-react";

// One line icon per top-level category, used where a product has no photo of its own yet
const ICONS: Record<string, LucideIcon> = {
  parts: Cog,
  lights: Lightbulb,
  locks: Lock,
  "tyres-tubes": CircleDot,
  "bags-baskets": ShoppingBasket,
  "child-seats": Baby,
  "pumps-tools": Wrench,
  "mudguards-stands": Bike,
  "bells-mirrors": BellRing,
  "helmets-rainwear": HardHat,
};

const CategoryIcon = ({ slug, className }: { slug: string; className?: string }) => {
  const Icon = ICONS[slug] ?? Package;
  return <Icon aria-hidden strokeWidth={1.5} className={className} />;
};

export default CategoryIcon;
