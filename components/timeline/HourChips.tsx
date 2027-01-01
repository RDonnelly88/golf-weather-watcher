"use client";

import { ArrowUp, Pause, Play } from "lucide-react";
import { motion } from "motion/react";

import { SkyIcon } from "@/components/timeline/SkyIcon";
import { cn } from "@/lib/cn";
import type { HourlyReading } from "@/lib/forecast";
import { SPRUNG } from "@/lib/motion";
import { describeSky } from "@/lib/weather-codes";
import { arrowRotation, compassPoint } from "@/lib/wind";

/**
 * The hours of the round, along the bottom of the picture they're drawn in.
 *
 * Pressing one shows the hole as it'll be then, and opens everything else known about it underneath.
 */
export default function HourChips({
  hours,
  at,
  open,
  panelId,
  playing,
  onChoose,
  onPlay,
  onPause,
}: {
  hours: HourlyReading[];
  /** The hour in the picture. */
  at: number;
  /** The hour that's open underneath, if one is. */
  open: number | null;
  panelId: string;
  playing: boolean;
  onChoose: (hour: number) => void;
  onPlay: () => void;
  onPause: () => void;
}) {
  const label = playing ? "Pause" : "Play the round";

  return (
    <div className="flex w-full max-w-3xl items-stretch gap-1.5">
      <button
        type="button"
        onClick={playing ? onPause : onPlay}
        aria-label={label}
        title={label}
        className="focus-ring flex w-10 shrink-0 items-center justify-center rounded-xl glass sm:w-12"
      >
        {playing ? (
          <Pause className="size-4 fill-current" aria-hidden />
        ) : (
          <Play className="size-4 fill-current" aria-hidden />
        )}
      </button>

      <ul className="grid min-w-0 flex-1 auto-cols-fr grid-flow-col gap-1.5">
        {hours.map((hour, i) => {
          const sky = describeSky(hour.code);
          const showing = i === at;

          return (
            <li key={hour.time} className="min-w-0">
              <button
                type="button"
                onClick={() => onChoose(i)}
                aria-expanded={open === i}
                aria-controls={open === i ? panelId : undefined}
                className={cn(
                  "focus-ring relative flex w-full flex-col items-center gap-0.5 rounded-xl glass py-1.5 text-xs",
                  showing && "text-(--ink)",
                )}
              >
                {showing && (
                  <motion.span
                    layoutId="hour-showing"
                    transition={SPRUNG}
                    className="absolute -inset-px rounded-xl bg-(--chalk)"
                  />
                )}
                <span className="tabular relative font-semibold">{hour.time.slice(11, 16)}</span>
                <SkyIcon kind={sky.kind} className="relative h-5 w-5 text-current" />
                <span className="sr-only">{sky.label}</span>
                <span className="tabular relative text-sm font-bold">
                  {Math.round(hour.temperature)}°
                </span>
                <span className="tabular relative flex items-center gap-0.5 whitespace-nowrap">
                  <ArrowUp
                    className="h-3 w-3"
                    style={{ transform: `rotate(${arrowRotation(hour.windDirection)}deg)` }}
                    aria-hidden
                  />
                  {Math.round(hour.windSpeed)}
                  <span className="sr-only">
                    mph {compassPoint(hour.windDirection)},{" "}
                    {hour.rainfall > 0 ? `${hour.rainfall.toFixed(1)} mm of rain` : "dry"}
                  </span>
                  <span className="max-sm:hidden" aria-hidden>
                    mph
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
