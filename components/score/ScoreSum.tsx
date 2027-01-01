import { motion } from "motion/react";

import { TONE } from "@/components/score/tone";
import { cn } from "@/lib/cn";
import { SWEEP } from "@/lib/motion";
import { WEIGHTS, toneFor, type FactorScore, type HazardKey, type RoundScore } from "@/lib/scoring";

type Weighted = FactorScore & { key: keyof typeof WEIGHTS };
const isWeighted = (factor: FactorScore): factor is Weighted => factor.key in WEIGHTS;

/** Every digit that matters and none that doesn't, so that the parts add up to the total. */
const exact = (value: number) => String(Number(value.toFixed(2)));

/** One of the things that changes the total. Pressing it says how it was worked out. */
function Step({
  label,
  open,
  panelId,
  className,
  onToggle,
  children,
}: {
  label: string;
  open: boolean;
  panelId: string;
  className?: string;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={open ? panelId : undefined}
      className={cn(
        "focus-ring shrink-0 rounded-xl bg-surface px-3 py-1.5 text-left transition-shadow",
        open ? "ring-2 ring-foreground" : "hover:shadow-md",
      )}
    >
      <span className="block text-xs text-muted-foreground">{label}</span>
      <span className={cn("tabular block text-sm leading-6 font-semibold md:text-base", className)}>
        {children}
      </span>
    </button>
  );
}

/** The parts of the sum that can be pressed. */
export type StepKey = "penalty" | "daylight" | HazardKey;

/**
 * The sum behind the score, drawn.
 *
 * Each block's as wide as its factor's worth, and as full as the factor scored. What comes off for a bad one follows,
 * and then whatever multiplies what's left.
 */
export default function ScoreSum({
  round,
  open,
  panelId,
  onToggle,
}: {
  round: RoundScore;
  open: StepKey | null;
  panelId: string;
  onToggle: (step: StepKey) => void;
}) {
  const pressing = (step: StepKey) => ({
    open: open === step,
    panelId,
    onToggle: () => onToggle(step),
  });
  const daylight = round.factors.find((factor) => factor.key === "daylight");

  return (
    <div className="flex flex-wrap items-start justify-end gap-x-4 gap-y-3">
      {/* Wide enough for the narrowest of them to keep its figures on one line, or the rest goes underneath */}
      <dl className="flex min-w-60 flex-1 gap-1 sm:min-w-136">
        {round.factors.filter(isWeighted).map((factor) => (
          <div
            key={factor.key}
            className="min-w-0"
            style={{ flexGrow: WEIGHTS[factor.key] * 100, flexBasis: 0 }}
          >
            <dt className="truncate text-xs text-muted-foreground">
              {factor.key === "temperature" ? "Temp" : factor.label}
            </dt>
            <dd className="leading-6 whitespace-nowrap">
              <span className="tabular text-sm font-semibold md:text-base">
                {exact(factor.score * WEIGHTS[factor.key])}
              </span>
              <span className="tabular text-xs text-muted-foreground max-sm:sr-only">
                {" "}
                <span aria-hidden>/</span>
                <span className="sr-only">out of </span> {Math.round(WEIGHTS[factor.key] * 100)}
              </span>
              <span className="mt-1 block h-3 overflow-hidden rounded-sm bg-surface-2" aria-hidden>
                <motion.span
                  className={cn("block h-full origin-left", TONE[toneFor(factor.score)].fill)}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: factor.score / 100 }}
                  transition={SWEEP}
                />
              </span>
            </dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {round.drag && (
          <Step
            label={`${round.drag.label} penalty`}
            className="text-poor"
            {...pressing("penalty")}
          >
            − {round.drag.points}
          </Step>
        )}
        {daylight && (
          <Step label="Light" {...pressing("daylight")}>
            × {exact(daylight.score / 100)}
          </Step>
        )}
        {round.hazards.map((hazard) => (
          <Step
            key={hazard.key}
            label={hazard.label}
            className="text-poor"
            {...pressing(hazard.key)}
          >
            × {exact(hazard.times)}
          </Step>
        ))}
        <p className="pl-2">
          <span className="block text-xs text-muted-foreground">Score</span>
          <span
            className={cn(
              "tabular block text-sm leading-6 font-bold md:text-base",
              TONE[toneFor(round.overall)].text,
            )}
          >
            = {round.overall}
          </span>
        </p>
      </div>
    </div>
  );
}
