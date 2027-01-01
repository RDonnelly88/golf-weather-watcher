"use client";

import { CalendarPlus } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { RoundSettings } from "@/hooks/useRoundSettings";
import { googleLink } from "@/lib/calendar";
import { roundQuery } from "@/lib/share";

const CHOICE =
  "focus-ring flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold hover:bg-surface-2";

/** Puts the round in a calendar, with a link back to its forecast. */
export default function CalendarButton({
  settings,
  zone,
}: {
  settings: RoundSettings;
  /** The course's time zone. */
  zone: string;
}) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label="Add to calendar"
        title="Add to calendar"
        className="focus-ring relative flex size-7 items-center justify-center rounded-full glass after:absolute after:-inset-2"
      >
        <CalendarPlus className="size-3.5" aria-hidden />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Add to calendar"
        className="grid w-60 rounded-2xl p-1.5"
      >
        <a
          className={CHOICE}
          href={googleLink(settings, zone, window.location.origin)}
          target="_blank"
          rel="noreferrer"
        >
          Google Calendar
        </a>
        <a
          className={CHOICE}
          href={`/round/calendar?${roundQuery(settings)}&zone=${encodeURIComponent(zone)}`}
        >
          Apple, Outlook and others
        </a>
      </PopoverContent>
    </Popover>
  );
}
