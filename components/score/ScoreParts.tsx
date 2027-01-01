"use client";

import { motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";

import FactorDial from "@/components/score/FactorDial";
import FactorHill from "@/components/score/FactorHill";
import ScoreSum, { type StepKey } from "@/components/score/ScoreSum";
import StepWorkings from "@/components/score/StepWorkings";
import { EASE } from "@/lib/motion";
import type { FactorKey, RoundConditions, RoundScore } from "@/lib/scoring";

/** What the score's made of: the five things, the sum they go into, and the workings of whichever one's pressed. */
export default function ScoreParts({
  round,
  conditions,
}: {
  round: RoundScore;
  conditions: RoundConditions;
}) {
  const still = useReducedMotion();
  const titleId = useId();
  const panelId = useId();
  /** Each opens next to what was pressed, so that isn't pushed out from under the finger. */
  const [dial, setDial] = useState<FactorKey | null>(null);
  const [step, setStep] = useState<StepKey | null>(null);
  const factor = round.factors.find(({ key }) => key === dial);
  // The round can change to one that hasn't got what was being looked at
  const shown =
    step === "daylight" ||
    (step === "penalty" ? round.drag : round.hazards.some(({ key }) => key === step))
      ? step
      : null;

  const arriving = {
    initial: still ? (false as const) : { opacity: 0, y: -8 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.25, ease: EASE },
  };

  return (
    <section aria-labelledby={titleId} className="space-y-4 md:space-y-6">
      <h2 id={titleId} className="text-2xl display md:text-3xl">
        What makes it {round.overall}
      </h2>

      <div className="grid grid-cols-5 gap-2 md:gap-6">
        {round.factors.map((each) => (
          <FactorDial
            key={each.key}
            factor={each}
            conditions={conditions}
            open={dial === each.key}
            panelId={panelId}
            onToggle={() => {
              setStep(null);
              setDial(dial === each.key ? null : each.key);
            }}
          />
        ))}
      </div>

      {factor && (
        <motion.div key={factor.key} {...arriving}>
          <FactorHill factor={factor} id={panelId} />
        </motion.div>
      )}

      <ScoreSum
        round={round}
        open={shown}
        panelId={panelId}
        onToggle={(pressed) => {
          setDial(null);
          setStep(shown === pressed ? null : pressed);
        }}
      />

      {shown && (
        <motion.div key={shown} {...arriving}>
          <StepWorkings round={round} step={shown} id={panelId} />
        </motion.div>
      )}
    </section>
  );
}
