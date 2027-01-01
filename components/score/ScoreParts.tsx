"use client";

import { motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";

import FactorBands from "@/components/score/FactorBands";
import FactorDial from "@/components/score/FactorDial";
import ScoreSum from "@/components/score/ScoreSum";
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
  const [open, setOpen] = useState<FactorKey | null>(null);
  const factor = round.factors.find(({ key }) => key === open);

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
            open={open === each.key}
            panelId={panelId}
            onToggle={() => setOpen(open === each.key ? null : each.key)}
          />
        ))}
      </div>

      {factor && (
        <motion.div
          key={factor.key}
          initial={still ? false : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: EASE }}
        >
          <FactorBands factor={factor} id={panelId} />
        </motion.div>
      )}

      <ScoreSum round={round} />
    </section>
  );
}
