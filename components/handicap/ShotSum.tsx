import Counter from "@/components/Counter";
import type { TeeSet } from "@/lib/handicap";

function Part({ value, label }: { value: number; label: string }) {
  return (
    <div className="min-w-0 text-center">
      <p className="tabular text-3xl leading-none display">
        <Counter value={value} from={value} />
      </p>
      <p className="mt-1.5 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

const Sign = ({ children }: { children: string }) => (
  <span className="text-2xl leading-none font-semibold text-muted-foreground">{children}</span>
);

/** Par, and the shots on top of it, and the score they come to. */
export default function ShotSum({ tee, strokes }: { tee: TeeSet; strokes: number }) {
  const gives = strokes < 0;
  return (
    <div className="flex items-start justify-between gap-2 sm:justify-start sm:gap-6">
      <Part value={tee.par} label="Par" />
      <Sign>{gives ? "−" : "+"}</Sign>
      <Part value={Math.abs(strokes)} label={gives ? "Shots you give" : "Shots you get"} />
      <Sign>=</Sign>
      <Part value={tee.par + strokes} label="Your target" />
    </div>
  );
}
