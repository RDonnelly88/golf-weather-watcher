import { motion } from "motion/react";

import { TONE } from "@/components/score/tone";
import { cn } from "@/lib/cn";
import { SWEEP } from "@/lib/motion";
import { WEIGHTS, toneFor, type FactorScore, type RoundScore } from "@/lib/scoring";

type Weighted = FactorScore & { key: keyof typeof WEIGHTS };
const isWeighted = (factor: FactorScore): factor is Weighted => factor.key in WEIGHTS;

/** Every digit that matters and none that doesn't, so that the parts add up to the total. */
const exact = (value: number) => String(Number(value.toFixed(2)));

function Step({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="shrink-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("tabular text-sm leading-6 font-semibold md:text-base", className)}>
        {children}
      </dd>
    </div>
  );
}

/**
 * The sum behind the score, drawn.
 *
 * Each block's as wide as its factor's worth, and as full as the factor scored. What comes off for a bad one follows,
 * and then whatever multiplies what's left.
 */
export default function ScoreSum({ round }: { round: RoundScore }) {
  const daylight = round.factors.find((factor) => factor.key === "daylight");

  return (
    <div className="flex flex-wrap items-start justify-end gap-x-4 gap-y-3">
      <dl className="flex min-w-60 flex-1 gap-1">
        {round.factors.filter(isWeighted).map((factor) => (
          <div
            key={factor.key}
            className="min-w-0"
            style={{ flexGrow: WEIGHTS[factor.key] * 100, flexBasis: 0 }}
          >
            <dt className="truncate text-xs text-muted-foreground">
              {factor.key === "temperature" ? "Temp" : factor.label}
            </dt>
            <dd className="leading-6">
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

      <dl className="flex flex-wrap justify-end gap-x-4 gap-y-1">
        {round.drag && (
          <Step label={`${round.drag.label} penalty`} className="text-poor">
            − {round.drag.points}
          </Step>
        )}
        {daylight && <Step label="Light">× {exact(daylight.score / 100)}</Step>}
        {round.hazards.map((hazard) => (
          <Step key={hazard.key} label={hazard.label} className="text-poor">
            × {exact(hazard.times)}
          </Step>
        ))}
        <Step label="Score" className={cn("font-bold", TONE[toneFor(round.overall)].text)}>
          = {round.overall}
        </Step>
      </dl>
    </div>
  );
}
