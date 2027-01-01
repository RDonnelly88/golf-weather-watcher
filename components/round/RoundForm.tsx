"use client";

import { Star } from "lucide-react";
import { motion } from "motion/react";

import CourseField from "@/components/round/CourseField";
import DateField from "@/components/round/DateField";
import TeeTimeField from "@/components/round/TeeTimeField";
import { Button } from "@/components/ui/button";
import type { useFavouriteCourses } from "@/hooks/useFavouriteCourses";
import type { RoundSettings } from "@/hooks/useRoundSettings";
import { cn } from "@/lib/cn";
import { SPRUNG } from "@/lib/motion";

/**
 * The round being asked about, and the title of the page's answer to it.
 *
 * The heading is the form: the course's name is what you press to change the course. There's no button, because every
 * control writes straight through to the query, so the form and the score can't be about different rounds.
 */
export default function RoundForm({
  settings,
  favourites,
  onChange,
}: {
  settings: RoundSettings;
  favourites: ReturnType<typeof useFavouriteCourses>;
  onChange: (changes: Partial<RoundSettings>) => void;
}) {
  // Saving and unsaving are the same control, which is why the course has to be chosen before it can be kept
  const kept = favourites.ready && favourites.isSaved(settings.course);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex max-w-full items-center gap-1">
        {/* As wide as the star, so the name's in the middle */}
        <span className="w-11 shrink-0 max-sm:hidden" aria-hidden />
        <CourseField
          id="course"
          course={settings.course}
          saved={favourites.courses}
          onChange={(course) => onChange({ course })}
        />
        <Button
          variant="bare"
          size="icon"
          className="h-11 w-11 shrink-0"
          aria-pressed={kept}
          // The icon says which way this goes, and the label says what pressing it does next
          aria-label={kept ? "Remove from your courses" : "Save to your courses"}
          title={kept ? "Remove from your courses" : "Save to your courses"}
          onClick={() => favourites.toggle(settings.course)}
          disabled={!favourites.ready}
        >
          <motion.span
            initial={false}
            animate={{ scale: kept ? [1, 1.5, 1] : 1, rotate: kept ? 72 : 0 }}
            transition={kept ? { duration: 0.4 } : SPRUNG}
          >
            <Star className={cn("size-5", kept && "fill-current text-(--sun)")} aria-hidden />
          </motion.span>
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <DateField id="date" date={settings.date} onChange={(date) => onChange({ date })} />
        <TeeTimeField
          id="tee-time"
          teeTime={settings.teeTime}
          length={settings.length}
          onChange={onChange}
        />
      </div>
    </div>
  );
}
