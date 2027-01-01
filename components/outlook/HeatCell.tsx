"use client";

import { format, parseISO } from "date-fns";
import { Moon } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

import PinFlag from "@/components/outlook/PinFlag";
import { heatFill } from "@/components/score/heat";
import { SkyIcon } from "@/components/timeline/SkyIcon";
import { cn } from "@/lib/cn";
import { SPRUNG } from "@/lib/motion";
import type { HourCell } from "@/lib/outlook";

/** How far apart the forecasts have to be, in points, for a square to be as small as it gets. */
const ALL_OVER = 60;
const SMALLEST = 0.66;

/**
 * One tee time on one day.
 *
 * Colour carries the score and the icon what's behind it, which is why the
 * accessible name spells the score out: a grid where the number exists only as
 * a shade is a grid that says nothing to a screen reader and not much to
 * anybody who can't separate the middle of the ramp.
 *
 * A button rather than a cell with a hover handler — hovering is a convenience
 * for a mouse, and focusing and tapping have to reach the same detail.
 *
 * How big the square is says how sure the forecast is, and what you press stays the same size.
 *
 * The name says everything the strip below would: the strip is a convenience
 * for the eye, and pointing every cell at it with `aria-describedby` would
 * read the whole thing out again on each of the hundred and nineteen.
 */
export default function HeatCell({
  cell,
  column,
  row,
  range,
  waiting,
  best,
  chosen,
  selected,
  onShow,
  onPin,
}: {
  cell: HourCell;
  /** Placed rather than flowed, so the chosen round can be drawn over it. */
  column: number;
  row: number;
  /** What it might turn out to score, when anybody can say. */
  range: [low: number, high: number] | undefined;
  /** Nobody can see it yet, so it hasn't arrived. */
  waiting: boolean;
  /** The best hour of the fortnight, which gets the flag. */
  best: boolean;
  /** Inside the round the form is set to. Outlined, and said out loud. */
  chosen: boolean;
  selected: boolean;
  /** Hover or focus: fill the strip without committing to anything. */
  onShow: () => void;
  /** Tap or Enter: hold it there. */
  onPin: () => void;
}) {
  const still = useReducedMotion();
  const clock = `${String(cell.hour).padStart(2, "0")}:00`;
  const when = `${clock} on ${format(parseISO(cell.time.slice(0, 10)), "EEEE d MMMM")}`;
  // Down and across at once, so the fortnight sweeps in on a diagonal rather
  // than a row at a time. The last of them is two thirds of
  // a second behind the first.
  const at = {
    gridColumn: column,
    gridRow: row,
    animationDelay: `${(column + row - 4) * 22}ms`,
    animationPlayState: waiting ? "paused" : undefined,
  };

  if (cell.dark) {
    return (
      <div
        style={at}
        className="flex h-10 cell-in items-center justify-center rounded-lg bg-surface-2/60"
        title={`Dark at ${when}`}
      >
        <Moon className="h-3 w-3 text-muted-foreground/60" aria-hidden />
        <span className="sr-only">Dark at {when}</span>
      </div>
    );
  }

  if (cell.score === null) {
    return (
      <div
        style={at}
        className="h-10 cell-in rounded-lg border border-dashed border-border"
        title={`No forecast for ${when}`}
      />
    );
  }

  const unsure = range ? Math.min(1, (range[1] - range[0]) / ALL_OVER) : 0;

  return (
    <button
      type="button"
      style={at}
      onMouseEnter={onShow}
      onFocus={onShow}
      onClick={onPin}
      aria-pressed={selected}
      className={cn(
        "focus-ring relative isolate flex h-10 cell-in items-center justify-center rounded-lg text-score-foreground transition-[scale] duration-150",
        // Already been and gone: still worth seeing the shape of, not worth
        // considering.
        cell.past && "opacity-35",
        // The flag's colour rather than the outline's, so that it isn't taken for the round that's set
        selected
          ? "z-10 scale-110 shadow-lg ring-2 ring-(--flag) ring-offset-2 ring-offset-bg"
          : "hover:z-10 hover:scale-110",
      )}
    >
      <motion.span
        aria-hidden
        className={cn("absolute inset-0 -z-10 rounded-lg", heatFill(cell.score.overall))}
        initial={false}
        animate={{ scale: 1 - (1 - SMALLEST) * unsure }}
        transition={SPRUNG}
      />
      {cell.sign && <SkyIcon kind={cell.sign.kind} className="h-5 w-5 text-current" />}
      {best && (
        <motion.span
          aria-hidden
          className="absolute -top-3.5 -right-1"
          // A fade's kept for anybody who's asked for less movement, and a flag fading in late is only late
          initial={still ? false : { y: -40, opacity: 0 }}
          animate={waiting ? undefined : { y: 0, opacity: 1 }}
          transition={{ ...SPRUNG, delay: 0.9 }}
        >
          <PinFlag className="h-7 w-6 drop-shadow" />
        </motion.span>
      )}
      <span className="sr-only">
        {cell.score.overall} out of 100, {when}, {cell.sky?.label}
        {cell.sign?.trouble && `, mostly down to ${cell.sign.trouble}`}
        {range && range[1] > range[0] && `, could be ${range[0]} to ${range[1]}`}
        {cell.past && ", already gone"}
        {best && ", the best of the fortnight"}
        {/* The outline is no use to a reader who can't see it. */}
        {chosen && ", your round"}
      </span>
    </button>
  );
}
