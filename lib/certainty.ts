import { CERTAINTY } from "@/lib/config";
import type { Certainty, HourlyReading, OutlookForecast } from "@/lib/forecast";
import { scoreOutlook } from "@/lib/outlook";

/** What one of the forecasts says about an hour. The rest of the hour's the same in all of them. */
export type Variation = Partial<HourlyReading>;

/**
 * How far apart the forecasts are, in points.
 *
 * Each of them is the whole fortnight over again with slightly different weather. Scoring every one the way the page
 * does says what disagreeing about the weather comes to in the end: a front that might arrive at two or at six moves
 * the score a lot, and a breeze of eight miles an hour or ten hardly at all.
 */
export function certaintyOf(
  forecast: OutlookForecast,
  variations: Map<string, Variation>[],
  length: number,
  now: Date,
): Certainty {
  const scores = new Map<string, number[]>();

  for (const variation of variations) {
    const varied = {
      ...forecast,
      // An hour this one doesn't reach is left out, so that a round it can't speak for isn't scored
      hours: forecast.hours.flatMap((hour) => {
        const changes = variation.get(hour.time);
        if (!changes) return [];
        // None of them says how cold the ground is, so it's as much warmer or colder as the air is
        const warmer = (changes.temperature ?? hour.temperature) - hour.temperature;
        return [{ ...hour, turf: hour.turf === null ? null : hour.turf + warmer, ...changes }];
      }),
    };
    for (const cell of scoreOutlook(varied, now, length).flatMap((day) => day.cells)) {
      if (cell.dark || !cell.score) continue;
      scores.set(cell.time, [...(scores.get(cell.time) ?? []), cell.score.overall]);
    }
  }

  return Object.fromEntries(
    [...scores].map(([time, all]) => {
      const sorted = all.toSorted((a, b) => a - b);
      const end = Math.floor(sorted.length * CERTAINTY.tails);
      return [time, [sorted.at(end) ?? 0, sorted.at(-1 - end) ?? 0]];
    }),
  );
}
