"use client";

/*
 * A named group of related readings has no native tag: the ones the rule
 * suggests are a form's fieldset, an address, a disclosure. This is a labelled
 * region of supplementary content, which is what `group` is for, and naming it
 * is what lets a screen reader — and a test — find it.
 */

import { format, parseISO } from "date-fns";
import { motion, useReducedMotion } from "motion/react";

import Counter from "@/components/Counter";
import Scene from "@/components/scene/Scene";
import { ScoreBar } from "@/components/score/ScoreBar";
import { TONE } from "@/components/score/tone";
import { Button } from "@/components/ui/button";
import { useLapse } from "@/hooks/useLapse";
import { cn } from "@/lib/cn";
import { finishTime } from "@/lib/forecast";
import type { HourCell } from "@/lib/outlook";
import { glassOn, lookOf } from "@/lib/scene";
import { toneFor } from "@/lib/scoring";
import { compassPoint } from "@/lib/wind";

const LABEL = "The tee time you're looking at";

/** Less sky than at the top of the page, so the golfer's big enough to see. */
const TOP = 118;
const BOTTOM = 330;

/**
 * Everything about the tee time under the pointer.
 *
 * Under the grid rather than in a tooltip on the square. A tooltip belongs to the mouse: a keyboard can't reach it, it
 * doesn't survive a tap, and there's no room in one for a golfer. This fills on hover, on focus and on a tap alike, and
 * stays the same height so the page doesn't jump as the pointer crosses the grid.
 *
 * Moving across the grid only changes the weather. Holding one has somebody go and play it, and the weather goes through
 * the round as they do.
 */
export default function HourDetail({
  cell,
  length,
  range,
  light,
  latitude,
  held,
  onChoose,
}: {
  cell: HourCell | null;
  length: number;
  /** What it might turn out to score, when anybody can say. */
  range: [low: number, high: number] | undefined;
  light: { sunrise: string | null; sunset: string | null };
  latitude: number;
  /** Whether it's been tapped, rather than just pointed at. */
  held: boolean;
  onChoose: (choice: { date: string; teeTime: string }) => void;
}) {
  // MotionConfig drops movement and keeps fades, and this should do neither
  const still = useReducedMotion();
  const lapse = useLapse(held && cell ? cell.time : null, cell?.hours.length ?? 0);
  const hour = cell?.hours.at(held ? lapse.at : 0);

  if (!cell?.score || !cell.conditions || !hour) {
    return (
      <p
        role="group"
        aria-label={LABEL}
        className="mt-4 flex min-h-52 items-center justify-center rounded-2xl bg-surface p-4 text-center text-sm text-muted-foreground"
      >
        Point at a tee time to see what you'd get.
      </p>
    );
  }

  const { conditions, score } = cell;
  const date = cell.time.slice(0, 10);
  const clock = `${String(cell.hour).padStart(2, "0")}:00`;
  const finish = finishTime(clock, length);
  const gusting = conditions.windGust > conditions.windSpeed + 2;

  return (
    <div
      role="group"
      aria-label={LABEL}
      className="mt-4 grid overflow-hidden rounded-2xl bg-surface md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
    >
      <div
        style={{ "--glass": glassOn(lookOf(hour, light)) } as React.CSSProperties}
        className="relative isolate h-52 text-(--chalk) md:h-full md:min-h-64"
      >
        <Scene
          look={lookOf(hour, light)}
          latitude={latitude}
          score={score.overall}
          shot={held ? cell.time : "looking"}
          top={TOP}
          bottom={BOTTOM}
          className="absolute inset-0 -z-10"
        />
        <p className="tabular mt-2 text-center text-7xl leading-none display md:mt-4 md:text-8xl">
          <Counter value={score.overall} from={score.overall} duration={0.4} />
        </p>
        {held && cell.hours.length > 1 && (
          <p
            className="tabular absolute right-3 bottom-3 rounded-full glass px-2 py-0.5 text-xs font-medium"
            aria-hidden
          >
            {hour.time.slice(11, 16)}
          </p>
        )}
      </div>

      {/* Keyed on the hour so each one's its own thing landing, and quick, because the pointer can cross a fortnight of
          them in a second. The one going out isn't animated on its way: it's got a button on it that'd still act on the
          hour you've just moved off. */}
      <motion.div
        key={cell.time}
        initial={still ? false : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.12, ease: "easeOut" }}
        className="flex flex-col gap-4 p-4 md:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="tabular section-title leading-tight">
              {clock}, {format(parseISO(date), "EEEE d MMMM")}
            </p>
            <p className="tabular mt-1 text-sm text-muted-foreground">
              Back in by {finish.clock}
              {range && range[1] > range[0] && ` · could be ${range[0]} to ${range[1]}`}
            </p>
          </div>
          <Button className="shrink-0" onClick={() => onChoose({ date, teeTime: clock })}>
            Tee off then
          </Button>
        </div>

        <dl className="grid gap-2.5">
          {score.factors.map((factor) => (
            <div key={factor.key} className="flex items-center gap-3 text-sm">
              <dt className="w-24 shrink-0">{factor.label}</dt>
              <dd className="flex min-w-0 flex-1 items-center gap-3">
                <ScoreBar score={factor.score} className="h-2.5 flex-1" />
                <span
                  className={cn(
                    "tabular w-7 shrink-0 text-right font-bold",
                    TONE[toneFor(factor.score)].text,
                  )}
                >
                  {factor.score}
                </span>
              </dd>
            </div>
          ))}
        </dl>

        <p className="tabular text-sm text-muted-foreground">
          {[
            `${Math.round(conditions.temperature)}°C, feels like ${Math.round(conditions.feelsLike)}°C`,
            `${Math.round(conditions.windSpeed)} mph ${compassPoint(hour.windDirection)}${gusting ? `, gusting ${Math.round(conditions.windGust)}` : ""}`,
            `${conditions.rainfall > 0 ? `${conditions.rainfall.toFixed(1)} mm` : "dry"} (${Math.round(conditions.rainChance)}%)`,
            ...score.hazards.map((hazard) => hazard.label.toLowerCase()),
          ].join(" · ")}
        </p>
      </motion.div>
    </div>
  );
}
