import { TZDate } from "@date-fns/tz";
import { addHours } from "date-fns";

import type { RoundSettings } from "@/hooks/useRoundSettings";
import { roundQuery } from "@/lib/share";

/**
 * A round as something to put in a calendar.
 *
 * The times are the course's, and go out as the same moment everywhere, so a round in Portugal's at the right time on a
 * phone that's still in Scotland. The score isn't in it: the link is, and opens whatever the forecast says by then.
 */

/** "20260926T120000Z" */
const stamp = (at: Date) => at.toISOString().replaceAll(/[-:]|\.\d+/g, "");

function eventOf(round: RoundSettings, zone: string, site: string) {
  const { course, date, teeTime, length } = round;
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  const [hour = 0, minute = 0] = teeTime.split(":").map(Number);
  const start = new Date(new TZDate(year, month - 1, day, hour, minute, zone).getTime());

  return {
    title: `Golf at ${course.name}`,
    start: stamp(start),
    end: stamp(addHours(start, length)),
    link: `${site}/round?${roundQuery(round)}`,
  };
}

/** Opens Google Calendar with the round filled in. */
export function googleLink(round: RoundSettings, zone: string, site: string): string {
  const { title, start, end, link } = eventOf(round, zone, site);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${start}/${end}`,
    location: round.course.name,
    details: `The latest forecast: ${link}`,
  })}`;
}

/** A name can have anything in it, and these mean something in a calendar file. */
const plain = (text: string) =>
  text.replaceAll(/[\\;,]/g, String.raw`\$&`).replaceAll(/\p{Cc}+/gu, " ");

const bytes = (text: string) => new TextEncoder().encode(text).length;

/** No line can be longer than 75 bytes. The rest goes on the next, after a space. */
function folded(line: string): string {
  const parts: string[] = [""];
  for (const letter of line) {
    const last = parts.at(-1) ?? "";
    if (bytes(last + letter) > 74) parts.push(letter);
    else parts[parts.length - 1] = last + letter;
  }
  return parts.join("\r\n ");
}

/** The file every other calendar opens. */
export function calendarFile(round: RoundSettings, zone: string, site: string, now: Date): string {
  const { title, start, end, link } = eventOf(round, zone, site);
  const { latitude, longitude, name } = round.course;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Golf Weather Watcher//EN",
    "BEGIN:VEVENT",
    // The same round's the same event, so adding it again doesn't make two of it
    `UID:${start}-${latitude.toFixed(4)}-${longitude.toFixed(4)}@golf-weather-watcher`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${plain(title)}`,
    `LOCATION:${plain(name)}`,
    `GEO:${latitude};${longitude}`,
    `DESCRIPTION:${plain(`The latest forecast: ${link}`)}`,
    `URL:${link}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(folded)
    .join("\r\n");
}
