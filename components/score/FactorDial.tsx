"use client";

import { motion, useReducedMotion } from "motion/react";
import { useId } from "react";

import FactorPicture from "@/components/score/FactorPicture";
import { TONE } from "@/components/score/tone";
import { cn } from "@/lib/cn";
import { SWEEP } from "@/lib/motion";
import { toneFor, type FactorScore, type RoundConditions } from "@/lib/scoring";

/** The ring's drawn on a hundred-square, so the way round it is 2πr of 46. */
const RADIUS = 46;
const ROUND = 2 * Math.PI * RADIUS;

/** One of the five things: a picture of it, with its score round the outside. Pressing it shows the workings. */
export default function FactorDial({
  factor,
  conditions,
  open,
  panelId,
  onToggle,
}: {
  factor: FactorScore;
  conditions: RoundConditions;
  open: boolean;
  panelId: string;
  onToggle: () => void;
}) {
  const id = useId();
  // A dash isn't a transform, so Motion would move it whatever's been asked for
  const still = useReducedMotion();
  const tone = TONE[toneFor(factor.score)];

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={open ? panelId : undefined}
      className="group focus-ring flex min-w-0 flex-col items-center rounded-2xl pb-1 text-center"
    >
      <span className="relative w-full max-w-36">
        <svg
          viewBox="-50 -50 100 100"
          className="block w-full transition-transform duration-200 group-hover:scale-105"
          aria-hidden
        >
          <defs>
            <clipPath id={id}>
              <circle r="40" />
            </clipPath>
          </defs>
          <circle r="40" className="fill-surface" />
          <g clipPath={`url(#${id})`}>
            <FactorPicture factor={factor.key} conditions={conditions} />
          </g>
          <circle
            r={RADIUS}
            fill="none"
            strokeWidth="6"
            className={open ? "stroke-border-strong" : "stroke-surface-2"}
          />
          <motion.circle
            r={RADIUS}
            fill="none"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={ROUND}
            transform="rotate(-90)"
            initial={still ? false : { strokeDashoffset: ROUND }}
            animate={{ strokeDashoffset: ROUND * (1 - factor.score / 100) }}
            transition={SWEEP}
            className={tone.stroke}
          />
        </svg>
        <span
          className={cn(
            "tabular absolute right-0 -bottom-1 rounded-full px-1.5 py-0.5 text-xs font-bold md:px-2 md:text-sm",
            tone.block,
          )}
        >
          {factor.score}
          <span className="sr-only"> out of 100 for</span>
        </span>
      </span>
      <span className="mt-2 max-w-full text-[0.8125rem] leading-tight font-semibold md:text-base">
        {SHORT_NAMES[factor.key]}
      </span>
      <span className="tabular mt-0.5 max-w-full text-xs leading-tight text-balance text-muted-foreground md:text-sm">
        {briefly(factor, conditions)}
      </span>
    </button>
  );
}

/** Five across a phone, so the long one's shortened. */
export const SHORT_NAMES = {
  rain: "Rain",
  temperature: "Temp",
  wind: "Wind",
  cloud: "Cloud",
  daylight: "Light",
} as const;

/** The reading in as few words as it'll go into. The whole of it's in the workings. */
function briefly({ key, at }: FactorScore, conditions: RoundConditions): string {
  switch (key) {
    case "rain":
      return conditions.rainfall > 0 ? `${conditions.rainfall.toFixed(1)} mm` : "Dry";
    case "temperature":
      return `Feels ${Math.round(conditions.feelsLike)}°C`;
    case "wind":
      return `${Math.round(conditions.windSpeed)} mph`;
    case "cloud":
      return `${Math.round(conditions.cloudCover)}%`;
    case "daylight":
      if (at === null) return "Not known";
      if (at === 100) return "All of it";
      return at === 0 ? "Dark" : `For ${Math.round(at)}%`;
  }
}
