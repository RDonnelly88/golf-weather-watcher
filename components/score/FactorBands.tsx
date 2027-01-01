import { ScoreBar } from "@/components/score/ScoreBar";
import { TONE } from "@/components/score/tone";
import { cn } from "@/lib/cn";
import { WEIGHTS, toneFor, type FactorScore } from "@/lib/scoring";

/** The table a factor was scored against, with the row it fell in picked out. */
export default function FactorBands({ factor, id }: { factor: FactorScore; id: string }) {
  const share = factor.key === "daylight" ? null : Math.round(WEIGHTS[factor.key] * 100);

  return (
    <div id={id} className="rounded-2xl bg-surface p-4 md:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="section-title">
          {factor.label} <span className="tabular font-normal">{factor.reading}</span>
        </h3>
        <p className="text-sm text-muted-foreground">
          {share === null ? "Multiplies the rest" : `${share}% of the score`}
        </p>
      </div>
      <ul className="mt-3 grid gap-x-6 gap-y-1 md:grid-cols-2">
        {factor.bands.map((band) => (
          <li
            key={band.label}
            className={cn(
              "flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm",
              band.active ? "bg-surface-2 font-semibold" : "text-muted-foreground",
            )}
          >
            <span className="w-36 shrink-0">{band.label}</span>
            <ScoreBar score={band.score} className="flex-1" />
            <span
              className={cn(
                "tabular w-7 shrink-0 text-right",
                band.active && TONE[toneFor(band.score)].text,
              )}
            >
              {band.score}
            </span>
          </li>
        ))}
      </ul>
      {factor.note && <p className="mt-2 px-2 text-sm text-muted-foreground">{factor.note}</p>}
    </div>
  );
}
