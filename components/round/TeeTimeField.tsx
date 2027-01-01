"use client";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/cn";
import { ROUND } from "@/lib/config";

/** What `glass` does, spelled out so that it takes the place of the field's own colours rather than fighting them. */
const GLASS = "border-(--glass-edge) bg-(--glass) px-2.5 text-(--chalk)";

/**
 * When you tee off and how long you'll be out.
 *
 * The two sit together because neither means much alone: the score covers the hours you're on the course, and a
 * four-hour round from six o'clock is a different question from a two-hour one.
 */
export default function TeeTimeField({
  id,
  teeTime,
  length,
  onChange,
}: {
  id: string;
  teeTime: string;
  length: number;
  onChange: (changes: { teeTime?: string; length?: number }) => void;
}) {
  return (
    <>
      <Input
        id={id}
        type="time"
        aria-label="Tee time"
        value={teeTime}
        onChange={(event) => {
          // An emptied time field reports "", which isn't a round
          if (event.target.value) onChange({ teeTime: event.target.value });
        }}
        // The browser draws its own clock, which has to be the one for a dark background
        className={cn(GLASS, "tabular w-auto text-sm scheme-dark")}
      />

      <Select value={String(length)} onValueChange={(next) => onChange({ length: Number(next) })}>
        <SelectTrigger className={cn(GLASS, "w-auto gap-1.5")} aria-label="Round length">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ROUND.lengths.map((hours) => (
            <SelectItem key={hours} value={String(hours)}>
              {hours} hours
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}
