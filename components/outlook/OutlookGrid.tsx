"use client";

import { format, isToday, parseISO } from "date-fns";
import { motion, useInView, useReducedMotion } from "motion/react";
import { useId, useRef, useState } from "react";

import HeatCell from "@/components/outlook/HeatCell";
import HourDetail from "@/components/outlook/HourDetail";
import PinFlag from "@/components/outlook/PinFlag";
import { HEAT_STEPS } from "@/components/score/heat";
import { SkyIcon } from "@/components/timeline/SkyIcon";
import { cn } from "@/lib/cn";
import { OUTLOOK, OUTLOOK_HOURS } from "@/lib/config";
import type { Certainty, OutlookForecast } from "@/lib/forecast";
import { SWEEP } from "@/lib/motion";
import { bestHour, chosenWindow, type ChosenRound, type OutlookDay } from "@/lib/outlook";
import type { Spoiler } from "@/lib/signs";

/** Wide enough to tap, which is what decides when the grid starts scrolling. */
const CELL = "2.5rem";

/** The pictures that aren't a sky, so they're named above the grid when they're on it. */
const SPOILERS: { kind: Spoiler; name: string }[] = [
  { kind: "cold", name: "Cold" },
  { kind: "hot", name: "Hot" },
  { kind: "windy", name: "Windy" },
  { kind: "dusk", name: "Getting dark" },
  { kind: "soggy", name: "Soggy" },
];

/** Column one is the day's name, so the hours begin at two. */
function columnOf(hour: number): number {
  return hour - OUTLOOK.firstHour + 2;
}

/**
 * The fortnight ahead at the chosen course, a tee time at a time.
 *
 * The picture beside it shows whatever was last tapped, or failing that whatever's under the pointer, or before either
 * the best hour of the fortnight, so it opens on the answer. Tapping the held hour again lets go of it.
 *
 * Everything's placed by column and row rather than left to flow. That's what lets the chosen round be drawn as one
 * box over the hours it covers, gaps included, instead of a border round each in turn.
 */
export default function OutlookGrid({
  forecast,
  days,
  certainty,
  round,
  latitude,
  onChoose,
}: {
  forecast: OutlookForecast;
  /** The same forecast, scored. */
  days: OutlookDay[];
  /** Turns up after the rest, if at all. */
  certainty: Certainty | undefined;
  round: ChosenRound;
  latitude: number;
  onChoose: (choice: { date: string; teeTime: string }) => void;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const titleId = useId();

  // The squares wait until there's somebody to see them arrive
  const gridRef = useRef<HTMLDivElement>(null);
  const seen = useInView(gridRef, { once: true, amount: 0.15 });
  const still = useReducedMotion();

  const best = bestHour(days);

  // Worked out for the whole grid rather than in the day it belongs to: something that moves from one parent to another
  // is taken away and put back, and it can't then be animated from where it was
  const row = days.findIndex((day) => chosenWindow(round, day.date) !== null);
  const covered = chosenWindow(round, days.at(row)?.date ?? "");

  // Tapping an hour means hold this one, so it has to survive the pointer drifting across the grid
  const activeTime = pinned ?? hovered ?? best?.time ?? null;
  const active = days.flatMap((day) => day.cells).find((cell) => cell.time === activeTime) ?? null;
  const shown = new Set(
    days.flatMap((day) => day.cells).flatMap((cell) => (cell.dark ? [] : (cell.sign?.kind ?? []))),
  );
  const light = forecast.days.find((day) => day.date === active?.time.slice(0, 10));

  return (
    <section aria-labelledby={titleId}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h2 id={titleId} className="text-2xl display md:text-3xl">
            The fortnight ahead
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            A {round.length}-hour round from each tee time. Where it isn't green, the icon's what's
            costing it the most.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <PinFlag className="h-4 w-4" />
            Best tee time
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3.5 w-6 rounded border-[3px] border-foreground" aria-hidden />
            Your round
          </span>
          <span className="flex items-center gap-1.5">
            Worse
            <span className="flex gap-0.5" aria-hidden>
              {HEAT_STEPS.map((fill) => (
                <span key={fill} className={cn("h-3.5 w-4 rounded-sm", fill)} />
              ))}
            </span>
            Better
          </span>
          {SPOILERS.filter(({ kind }) => shown.has(kind)).map(({ kind, name }) => (
            <span key={kind} className="flex items-center gap-1">
              <SkyIcon kind={kind} className="h-4 w-4" />
              {name}
            </span>
          ))}
          {certainty && (
            <span className="flex items-center gap-1.5">
              <span className="flex items-center gap-0.5" aria-hidden>
                <span className="h-2 w-2.5 rounded-xs bg-muted-foreground" />
                <span className="h-3.5 w-4 rounded-sm bg-muted-foreground" />
              </span>
              Bigger is surer
            </span>
          )}
        </div>
      </div>

      {/* Sideways on a phone: seventeen columns and a day name won't go across four hundred pixels, and a square
          smaller than a fingertip is worse than scrolling. The scroll padding keeps the day names off whatever was just
          scrolled to, and the padding at the top is room for the flag. */}
      <div
        ref={gridRef}
        // Positioned, or the words only a screen reader gets hang out of the side and the whole page scrolls
        className="relative -mx-4 mt-3 overflow-x-auto pt-3 pb-2 md:mx-0"
        style={{ scrollPaddingLeft: "5rem" }}
      >
        <div
          className="grid min-w-max gap-1 pr-4 md:gap-1.5 md:pr-1"
          style={{
            gridTemplateColumns: `auto repeat(${OUTLOOK_HOURS.length}, minmax(${CELL}, 1fr))`,
          }}
          onMouseLeave={() => setHovered(null)}
        >
          <span
            className="sticky left-0 z-30 bg-bg"
            style={{ gridColumn: 1, gridRow: 1 }}
            aria-hidden
          />
          {OUTLOOK_HOURS.map((hour, column) => (
            <p
              key={hour}
              className="tabular pb-0.5 text-center text-xs text-muted-foreground"
              style={{ gridColumn: column + 2, gridRow: 1 }}
            >
              {String(hour).padStart(2, "0")}
            </p>
          ))}

          {days.map((day, index) => {
            const date = parseISO(day.date);
            const today = isToday(date);
            const chosen = chosenWindow(round, day.date);

            return (
              <div key={day.date} className="contents">
                <p
                  className={cn(
                    // Stays put, so the day can still be read once the grid's been scrolled sideways. It covers the gap beside it
                    // as well, or the squares going past show through
                    "sticky left-0 z-30 -mr-1 flex items-center bg-bg pr-3 pl-4 text-sm md:pl-0",
                    today ? "font-bold text-foreground" : "text-muted-foreground",
                  )}
                  style={{ gridColumn: 1, gridRow: index + 2 }}
                >
                  <span className="w-12">{today ? "Today" : format(date, "EEE")}</span>
                  <span className="tabular text-xs text-muted-foreground max-sm:hidden">
                    {format(date, "d MMM")}
                  </span>
                  <span className="tabular text-xs text-muted-foreground sm:hidden">
                    {format(date, "d")}
                  </span>
                </p>

                {day.cells.map((cell) => (
                  <HeatCell
                    key={cell.time}
                    cell={cell}
                    column={columnOf(cell.hour)}
                    row={index + 2}
                    range={certainty?.[cell.time]}
                    waiting={!seen && !still}
                    best={cell.time === best?.time}
                    chosen={
                      chosen !== null &&
                      cell.hour >= chosen.firstHour &&
                      cell.hour <= chosen.lastHour
                    }
                    selected={activeTime === cell.time}
                    onShow={() => setHovered(cell.time)}
                    onPin={() => setPinned((held) => (held === cell.time ? null : cell.time))}
                  />
                ))}
              </div>
            );
          })}

          {covered && (
            /* Laid over the hours it covers, a little proud of them, so it reads as one window. `layout` is what makes
               it travel to a new tee time instead of turning up at one. */
            <motion.span
              aria-hidden
              layout
              transition={SWEEP}
              className="pointer-events-none z-20 -m-1 rounded-xl border-[3px] border-foreground"
              style={{
                gridColumn: `${columnOf(covered.firstHour)} / span ${covered.lastHour - covered.firstHour + 1}`,
                gridRow: row + 2,
              }}
            />
          )}
        </div>
      </div>

      <HourDetail
        cell={active}
        length={round.length}
        range={active ? certainty?.[active.time] : undefined}
        latitude={latitude}
        light={light ?? { sunrise: null, sunset: null }}
        held={pinned !== null}
        onChoose={onChoose}
      />
    </section>
  );
}
