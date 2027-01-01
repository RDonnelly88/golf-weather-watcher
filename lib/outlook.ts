import { NUDGE, OUTLOOK, OUTLOOK_HOURS } from "@/lib/config";
import {
  hourStamp,
  minutesOfDay,
  roundHours,
  summariseRound,
  type HourlyReading,
  type OutlookForecast,
} from "@/lib/forecast";
import { lightOver, scoreRound, type RoundConditions, type RoundScore } from "@/lib/scoring";
import { signOf, usualSky, type Sign } from "@/lib/signs";
import type { Sky } from "@/lib/weather-codes";

/**
 * The fortnight ahead, a tee time at a time.
 *
 * Each cell is a whole round teeing off in that hour, as long as the one that's set, and scored the same way. So the
 * square your round starts on always says what the top of the page does.
 */

export type HourCell = {
  /** Local at the course: "2026-09-26T15:00". */
  time: string;
  hour: number;
  /** The round's hours. Empty when the forecast stops before the round does. */
  hours: HourlyReading[];
  conditions: RoundConditions | null;
  score: RoundScore | null;
  /** What it's doing for most of the round. */
  sky: Sky | null;
  /** What's drawn on the square. */
  sign: Sign | null;
  /** The sun's down for the whole of the first hour, so nobody's teeing off in it. */
  dark: boolean;
  /** Begun or over, by the clock at the course, so no longer a tee time. */
  past: boolean;
};

export type OutlookDay = {
  date: string;
  cells: HourCell[];
};

/**
 * The time it is at the course, as a local timestamp.
 *
 * Built by shifting the instant by the course's offset and then reading it in
 * UTC, which is the one way to get another place's wall clock without a
 * timezone database.
 */
export function courseTime(utcOffsetSeconds: number, now: Date): string {
  const shifted = new Date(now.getTime() + utcOffsetSeconds * 1000);
  return shifted.toISOString().slice(0, 16);
}

export function scoreOutlook(forecast: OutlookForecast, now: Date, length: number): OutlookDay[] {
  const byTime = new Map(forecast.hours.map((hour) => [hour.time, hour]));
  const here = courseTime(forecast.utcOffsetSeconds, now);

  return forecast.days.map((day) => ({
    date: day.date,
    cells: OUTLOOK_HOURS.map((hour) => {
      const time = hourStamp(day.date, hour);
      const asked = roundHours({ date: day.date, startHour: hour, length });
      const found = asked.flatMap((at) => byTime.get(at) ?? []);
      // Most of a round's weather isn't the weather for the round
      const hours = found.length === length ? found : [];

      const conditions =
        hours.length === 0 ? null : summariseRound({ ...day, hours }, { startHour: hour, length });

      const score = conditions && scoreRound(conditions);

      return {
        time,
        hour,
        hours,
        conditions,
        score,
        sky: usualSky(hours),
        sign: score && conditions && signOf(score, conditions, hours),
        dark:
          day.sunrise !== null &&
          day.sunset !== null &&
          lightOver({
            start: hour * 60,
            end: (hour + 1) * 60,
            sunrise: minutesOfDay(day.sunrise),
            sunset: minutesOfDay(day.sunset),
          }) === 0,
        // Started, not finished: you can't tee off at two o'clock at half past two
        past: time <= here,
      };
    }),
  }));
}

/** The best tee time there is, for the flag. */
export function bestHour(days: OutlookDay[]): HourCell | null {
  let best: { cell: HourCell; overall: number } | null = null;

  for (const day of days) {
    for (const cell of day.cells) {
      const overall = cell.past || cell.dark ? undefined : cell.score?.overall;
      if (overall === undefined) continue;
      if (best === null || overall > best.overall) best = { cell, overall };
    }
  }

  return best === null ? null : best.cell;
}

/** The round the form is set to, so the grid can show where it falls. */
export type ChosenRound = {
  date: string;
  startHour: number;
  length: number;
};

/**
 * A better tee time than the one that's set, near enough to it on the same day to be worth a phone call.
 *
 * Null when there isn't one, or when the round's already teed off or isn't on the grid.
 */
export function betterTime(
  days: OutlookDay[],
  round: ChosenRound,
): { cell: HourCell; by: number } | null {
  const cells = days.find((day) => day.date === round.date)?.cells ?? [];
  const set = cells.find((cell) => cell.hour === round.startHour);
  if (!set?.score || set.past) return null;

  const score = set.score.overall;
  const better = cells
    .filter((cell) => !cell.past && !cell.dark && cell.score)
    .filter((cell) => Math.abs(cell.hour - round.startHour) <= NUDGE.within)
    .map((cell) => ({ cell, by: (cell.score?.overall ?? 0) - score }))
    .filter(({ by }) => by >= NUDGE.atLeast)
    // The most to gain, and of those the least to move
    .toSorted(
      (a, b) =>
        b.by - a.by ||
        Math.abs(a.cell.hour - round.startHour) - Math.abs(b.cell.hour - round.startHour),
    );
  return better.at(0) ?? null;
}

/**
 * The hours of a day the chosen round covers, clipped to the hours drawn.
 *
 * Null when the round is on another day or falls entirely outside them. A
 * round that runs past the last hour is clipped rather than dropped: the part
 * of it on the grid is still the part being asked about.
 */
export function chosenWindow(
  round: ChosenRound,
  date: string,
): { firstHour: number; lastHour: number } | null {
  if (round.date !== date) return null;

  const firstHour = Math.max(round.startHour, OUTLOOK.firstHour);
  const lastHour = Math.min(round.startHour + round.length - 1, OUTLOOK.lastHour);

  return lastHour < firstHour ? null : { firstHour, lastHour };
}
