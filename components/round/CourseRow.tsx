import { MapPin, Star } from "lucide-react";
import { motion } from "motion/react";

import Counter from "@/components/Counter";
import PinFlag from "@/components/outlook/PinFlag";
import { TONE } from "@/components/score/tone";
import { SkyIcon } from "@/components/timeline/SkyIcon";
import { cn } from "@/lib/cn";
import { EASE, SWEEP } from "@/lib/motion";
import type { CourseScore } from "@/lib/queries";
import type { Look } from "@/lib/scene";
import { toneFor } from "@/lib/scoring";

/** Spelled out, because Tailwind can only make a class it can read. */
const SKIES = {
  day: "from-(--sky-day-1) to-(--sky-day-2)",
  gold: "from-(--sky-gold-1) to-(--sky-gold-2)",
  grey: "from-(--sky-grey-1) to-(--sky-grey-2)",
  night: "from-(--sky-night-1) to-(--sky-night-2)",
};

function skyOf(look: Look): keyof typeof SKIES {
  if (look.night > 0.5) return "night";
  if (look.cloud > 0.6 || look.rain > 0 || look.snow || look.fog) return "grey";
  return look.golden > 0.5 ? "gold" : "day";
}

/** Somewhere to play: the sky there, its name, and what your round would score. */
export default function CourseRow({
  id,
  name,
  detail,
  saved,
  score,
  best,
  highlighted,
  listId,
  place,
  onChoose,
  onPoint,
}: {
  id: string;
  name: string;
  detail: string;
  saved: boolean;
  /** Undefined until it's known, and null when it won't be. */
  score: CourseScore | null | undefined;
  /** The best of the ones on show. */
  best: boolean;
  highlighted: boolean;
  listId: string;
  /** How far down the list it is, so they come in one after another. */
  place: number;
  onChoose: () => void;
  onPoint: () => void;
}) {
  return (
    <motion.div
      id={id}
      role="option"
      // Never focused itself, as the input points at it, but it has to be focusable for the role to be allowed
      tabIndex={-1}
      aria-selected={highlighted}
      onClick={onChoose}
      onMouseEnter={onPoint}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE, delay: Math.min(place, 8) * 0.035 }}
      className="relative flex w-full cursor-pointer items-center gap-3 rounded-xl p-2 text-left"
    >
      {highlighted && (
        <motion.span
          layoutId={`${listId}-here`}
          transition={{ duration: 0.2, ease: EASE }}
          className="absolute inset-0 -z-10 rounded-xl bg-surface-2"
          aria-hidden
        />
      )}

      <span
        className={cn(
          "relative flex size-11 shrink-0 items-center justify-center rounded-xl",
          score ? ["bg-linear-to-b", SKIES[skyOf(score.look)]] : "bg-muted",
        )}
      >
        {score ? (
          <motion.span
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={SWEEP}
          >
            <SkyIcon
              kind={score.sky.kind}
              className={score.sky.kind === "clear" ? "text-(--sun)" : "text-(--chalk)"}
            />
          </motion.span>
        ) : (
          <MapPin className="size-4 text-muted-foreground" aria-hidden />
        )}
      </span>

      <span className="relative min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate font-semibold">{name}</span>
          {saved && (
            <Star className="size-3.5 shrink-0 fill-(--sun) text-(--sun-ink)" aria-hidden />
          )}
        </span>
        <span className="block truncate text-xs text-muted-foreground">{detail}</span>
      </span>

      {best && (
        <span className="relative shrink-0">
          <PinFlag className="h-5" />
          <span className="sr-only">The best of these,</span>
        </span>
      )}
      <span className="tabular relative w-12 shrink-0 text-right text-2xl leading-none display">
        {score && (
          <span className={TONE[toneFor(score.overall)].text}>
            <Counter value={score.overall} />
            <span className="sr-only"> out of 100</span>
          </span>
        )}
        {score === undefined && (
          <span className="ml-auto block h-5 w-8 animate-pulse rounded-md bg-muted" aria-hidden />
        )}
      </span>
    </motion.div>
  );
}
