import { addHours, format, parseISO } from "date-fns";
import { z } from "zod";

import type { RoundSettings } from "@/hooks/useRoundSettings";
import { ROUND } from "@/lib/config";
import type { HourlyReading } from "@/lib/forecast";
import { lookOf } from "@/lib/scene";
import { toneFor, type Tone } from "@/lib/scoring";

/**
 * A round as a link, so that somebody else opens the one you're looking at.
 *
 * Everything in one of these was written by whoever sent it, so it's checked before any of it's used.
 */

const Link = z.object({
  course: z.string().trim().min(1).max(80),
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  date: z.iso.date(),
  tee: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  hours: z.coerce.number().pipe(z.literal(ROUND.lengths)),
});

/** What a round's link and its picture both end in. */
export function roundQuery({ course, date, teeTime, length }: RoundSettings): string {
  return new URLSearchParams({
    course: course.name,
    lat: course.latitude.toFixed(4),
    lon: course.longitude.toFixed(4),
    date,
    tee: teeTime,
    hours: String(length),
  }).toString();
}

/** The round a link's for, or null when it isn't a whole one. */
export function readRound(params: unknown): RoundSettings | null {
  const { data } = Link.safeParse(params);
  if (!data) return null;
  return {
    course: { name: data.course, latitude: data.lat, longitude: data.lon },
    date: data.date,
    teeTime: data.tee,
    length: data.hours,
  };
}

/** "Sat 26 Sep, 13:00 to 17:00" */
export function whenOf({ date, teeTime, length }: RoundSettings): string {
  const start = parseISO(`${date}T${teeTime}`);
  return `${format(start, "EEE d MMM, HH:mm")} to ${format(addHours(start, length), "HH:mm")}`;
}

/** The skies there's a picture of. */
type Backdrop = "fine" | "grey" | "wet" | "dark";

/** Which of the pictures in `assets/share` to put a round's score on. */
export function backdropOf(
  hours: HourlyReading[],
  sun: { sunrise: string | null; sunset: string | null },
  score: number,
): `${Backdrop}-${Tone}` {
  const looks = hours.map((hour) => lookOf(hour, sun));
  const most = (test: (look: (typeof looks)[number]) => boolean) =>
    looks.filter(test).length * 2 > looks.length;

  const tone = toneFor(score);
  // There's no such thing as a good round in the dark, so there's only the one picture of it
  if (tone === "poor" && most((look) => look.night > 0.5)) return "dark-poor";
  if (looks.some((look) => look.rain > 0 || look.snow)) return `wet-${tone}`;
  return most((look) => look.cloud > 0.6 || look.fog) ? `grey-${tone}` : `fine-${tone}`;
}
