import { calendarFile } from "@/lib/calendar";
import { readRound } from "@/lib/share";

/** Whether it's a time zone there is, as anybody can write a link. */
function isZone(zone: string | null): zone is string {
  if (!zone) return false;
  try {
    Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** A round for a calendar. A file from a page rather than one made in the browser, as an iPhone opens this one itself. */
export function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const round = readRound(Object.fromEntries(searchParams));
  const zone = searchParams.get("zone");
  if (!round || !isZone(zone)) return new Response("That isn't a round.", { status: 400 });

  return new Response(calendarFile(round, zone, origin, new Date()), {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": 'attachment; filename="golf.ics"',
    },
  });
}
