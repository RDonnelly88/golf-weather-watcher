import { motion } from "motion/react";

import { CHANGE } from "@/lib/motion";
import type { FactorKey, RoundConditions } from "@/lib/scoring";

/** Drawn on a square this size either side of the middle. */
const HALF = 40;
/** Low enough that the waves don't show over the rim. */
const EMPTY = HALF + 5;

/** What fills the gauge, and what'd have to fall to fill it. */
const FULL_MM = 6;
const COLDEST = -5;
const HOTTEST = 35;

const share = (value: number) => Math.min(1, Math.max(0, value));

/**
 * One of the five things, as it'll be: the gauge fills with what falls, the blades turn with the wind, the cloud
 * covers as much of the sun as it's going to, and the sun's as far round as it'll have got.
 */
export default function FactorPicture({
  factor,
  conditions,
}: {
  factor: FactorKey;
  conditions: RoundConditions;
}) {
  if (factor === "rain") {
    const level = conditions.rainfall > 0 ? 0.18 + 0.72 * share(conditions.rainfall / FULL_MM) : 0;
    return (
      <g>
        <motion.g
          initial={{ y: EMPTY }}
          animate={{ y: EMPTY - level * HALF * 2 }}
          transition={CHANGE}
        >
          <path
            className="scene-wave"
            d={`M-80 0 ${"q10 -6 20 0 t20 0 ".repeat(4)} V90 H-80 Z`}
            fill="hsl(var(--info))"
            opacity="0.85"
          />
        </motion.g>
        <path
          d="M0 -18 C9 -5 12 1 12 7 A12 12 0 0 1 -12 7 C-12 1 -9 -5 0 -18 Z"
          fill={level > 0.5 ? "var(--chalk)" : "hsl(var(--info))"}
        />
        {/* Nothing falling, so it's crossed out */}
        {level === 0 && (
          <path
            d="M-18 18 L18 -18"
            stroke="hsl(var(--foreground))"
            strokeWidth="4"
            strokeLinecap="round"
          />
        )}
      </g>
    );
  }

  if (factor === "temperature") {
    const level = share((conditions.temperature - COLDEST) / (HOTTEST - COLDEST));
    return (
      <g>
        <rect x="-7" y="-28" width="14" height="44" rx="7" fill="hsl(var(--muted))" />
        <circle cy="19" r="11" fill="var(--flag)" />
        <path d="M0 16 V-21" stroke="hsl(var(--muted))" strokeWidth="6" strokeLinecap="round" />
        <motion.path
          d="M0 16 V-21"
          stroke="var(--flag)"
          strokeWidth="6"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: Math.max(0.02, level) }}
          transition={CHANGE}
        />
        <path
          d="M12 -20 h6 M12 -10 h4 M12 0 h6"
          stroke="hsl(var(--muted-foreground))"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
    );
  }

  if (factor === "wind") {
    return (
      <g stroke="hsl(var(--foreground))" strokeLinecap="round" fill="none">
        <path d="M0 -6 V34" strokeWidth="4" />
        <g transform="translate(0 -6)">
          <g
            className={conditions.windSpeed >= 1 ? "scene-turn" : undefined}
            style={{ animationDuration: `${(24 / Math.max(1, conditions.windSpeed)).toFixed(2)}s` }}
          >
            <path d="M0 0 V-25 M0 0 L21.6 12.5 M0 0 L-21.6 12.5" strokeWidth="5" />
            <circle r="25" stroke="none" />
          </g>
          <circle r="3.5" fill="var(--flag)" stroke="none" />
        </g>
      </g>
    );
  }

  if (factor === "cloud") {
    const cover = share(conditions.cloudCover / 100);
    return (
      <g>
        <circle r="17" cx="2" cy="-3" fill="var(--sun-ink)" />
        <motion.path
          d="M-22 20 C-36 20 -35 3 -22 3 C-21 -13 4 -15 9 -2 C25 -5 29 20 12 20 Z"
          fill="hsl(var(--muted-foreground))"
          initial={{ x: 62 }}
          animate={{ x: 24 * (1 - cover) }}
          transition={CHANGE}
        />
      </g>
    );
  }

  const { daylight } = conditions;
  const middle = daylight
    ? ((daylight.start + daylight.end) / 2 - daylight.sunrise) /
      (daylight.sunset - daylight.sunrise)
    : 0.5;
  // Carries on round under the horizon when it's dark
  const turn = Math.PI * Math.min(1.35, Math.max(-0.35, middle));
  return (
    <g>
      <path
        d="M-25 10 A25 25 0 0 1 25 10"
        fill="none"
        stroke="hsl(var(--border-strong))"
        strokeWidth="2.5"
        strokeDasharray="0.1 6"
        strokeLinecap="round"
      />
      <motion.circle
        r="9"
        fill="var(--sun-ink)"
        initial={{ cx: -25, cy: 10 }}
        animate={{ cx: -25 * Math.cos(turn), cy: 10 - 25 * Math.sin(turn) }}
        transition={CHANGE}
      />
      <rect x={-HALF} y="12" width={HALF * 2} height={HALF} fill="hsl(var(--surface))" />
      <path
        d="M-29 12 H29"
        stroke="hsl(var(--foreground))"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </g>
  );
}
