import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  Flame,
  Snowflake,
  Sun,
  Sunset,
  Wind,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/cn";
import type { Sign } from "@/lib/signs";

const ICONS: Record<Sign["kind"], LucideIcon> = {
  clear: Sun,
  "partly-cloudy": CloudSun,
  cloudy: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  snow: CloudSnow,
  thunderstorm: CloudLightning,
  cold: Snowflake,
  hot: Flame,
  windy: Wind,
  dusk: Sunset,
  soggy: Droplets,
};

/**
 * A sky, or whatever's wrong with a round, drawn. Sun is the only one tinted — everything else is weather, and
 * colouring drizzle differently from rain says more than the difference is
 * worth.
 */
export function SkyIcon({ kind, className }: { kind: Sign["kind"]; className?: string }) {
  const Icon = ICONS[kind];
  return (
    <Icon
      aria-hidden
      className={cn("h-5 w-5", kind === "clear" ? "text-fair" : "text-muted-foreground", className)}
    />
  );
}
