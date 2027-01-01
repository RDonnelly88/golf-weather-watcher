import FactorHill from "@/components/score/FactorHill";
import type { StepKey } from "@/components/score/ScoreSum";
import type { RoundScore } from "@/lib/scoring";

/** How a step of the sum was worked out. */
export default function StepWorkings({
  round,
  step,
  id,
}: {
  round: RoundScore;
  step: StepKey;
  id: string;
}) {
  const { drag, factors, hazards } = round;
  const wanted = step === "penalty" ? drag?.key : step;
  const factor = factors.find(({ key }) => key === wanted);
  if (factor) {
    return <FactorHill factor={factor} drag={(step === "penalty" && drag) || undefined} id={id} />;
  }

  const hazard = hazards.find(({ key }) => key === step);
  if (!hazard) return null;

  const { key, curve, times } = hazard;
  if (key !== "thunder" && curve) {
    return (
      <FactorHill factor={{ ...hazard, key, curve, score: Math.round(times * 100) }} id={id} />
    );
  }
  return (
    <div id={id} className="rounded-2xl bg-surface p-4 md:px-5">
      <h3 className="section-title">
        {hazard.label} <span className="font-normal">{hazard.reading}</span>
      </h3>
      <p className="tabular mt-2 text-sm text-muted-foreground">
        {hazard.note}, so there's only {Math.round(times * 100)}% of the score left.
      </p>
    </div>
  );
}
