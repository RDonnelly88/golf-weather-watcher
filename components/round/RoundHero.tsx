"use client";

import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";

import Counter from "@/components/Counter";
import CalendarButton from "@/components/round/CalendarButton";
import RoundForm from "@/components/round/RoundForm";
import ShareButton from "@/components/round/ShareButton";
import Scene from "@/components/scene/Scene";
import SoundToggle from "@/components/SoundToggle";
import ThemeToggle from "@/components/ThemeToggle";
import HourChips from "@/components/timeline/HourChips";
import HourPanel from "@/components/timeline/HourPanel";
import type { useFavouriteCourses } from "@/hooks/useFavouriteCourses";
import { useLapse } from "@/hooks/useLapse";
import type { RoundSettings } from "@/hooks/useRoundSettings";
import { useSoundChoice } from "@/hooks/useSounds";
import { finishTime, summariseHour, type RoundForecast } from "@/lib/forecast";
import { EASE, SPRUNG } from "@/lib/motion";
import type { betterTime } from "@/lib/outlook";
import { startHourOf } from "@/lib/round";
import { MIST, glassOn, lookOf } from "@/lib/scene";
import { scoreRound, type RoundScore } from "@/lib/scoring";

/**
 * The top of the page: the round, its score, and the hole it's played on.
 *
 * The score's the number in the sky, and where the golfer's ball ends up is the same number again. The picture goes
 * through the round an hour at a time, and the card underneath goes with it.
 */
export default function RoundHero({
  settings,
  favourites,
  onChange,
  forecast,
  round,
  better,
  failed,
}: {
  settings: RoundSettings;
  favourites: ReturnType<typeof useFavouriteCourses>;
  onChange: (changes: Partial<RoundSettings>) => void;
  forecast: RoundForecast | undefined;
  round: RoundScore | null;
  better: ReturnType<typeof betterTime>;
  failed: boolean;
}) {
  const still = useReducedMotion();
  const panelId = useId();
  /** Goes up each time they're asked to hit it again. */
  const [goes, setGoes] = useState(0);
  const sound = useSoundChoice();

  const { course, date, teeTime, length } = settings;
  const asked = round && `${course.name} ${date} ${teeTime} ${length} ${round.overall}`;
  const shot = asked && `${asked} ${goes}`;
  const hours = forecast?.hours ?? [];
  const lapse = useLapse(asked, hours.length);

  const hour = hours.at(lapse.at);
  const look = forecast && hour ? lookOf(hour, forecast) : MIST;
  const finish = finishTime(teeTime, length);

  return (
    <>
      <section
        aria-label="Your round"
        style={{ "--glass": glassOn(look) } as React.CSSProperties}
        className="relative isolate flex h-[38.5rem] flex-col items-center px-3 pt-3 pb-4 text-(--chalk) text-shadow-(--lettering) md:h-[42rem] md:px-6 md:pt-5 md:pb-6"
      >
        <Scene
          look={look}
          score={round?.overall ?? null}
          shot={shot}
          live
          sound={sound.on}
          south={course.latitude < 0}
          className="absolute inset-0 -z-10"
        />

        <header className="flex w-full max-w-[1240px] items-center justify-between gap-4">
          <h1 className="text-sm font-semibold tracking-tight md:text-base">
            Golf Weather Watcher
          </h1>
          <div className="flex items-center gap-2">
            {settings.date && <ShareButton settings={settings} />}
            <SoundToggle on={sound.on} onToggle={sound.toggle} />
            <ThemeToggle />
          </div>
        </header>

        <div className="mt-2 w-full md:mt-0">
          <RoundForm settings={settings} favourites={favourites} onChange={onChange} />
        </div>

        <div aria-live="polite" className="flex flex-col items-center">
          {forecast && round && (
            <>
              <h2 className="sr-only">
                {round.overall} out of 100 at {course.name}, back in by {finish.clock}
                {finish.nextDay && " the next day"}
              </h2>
              <motion.p
                key={shot}
                aria-hidden
                initial={still ? false : { opacity: 0, scale: 0.7, y: 30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.7, ease: EASE }}
                className="tabular relative text-[clamp(8.5rem,38vw,13rem)] leading-[0.95] display md:text-[15rem]"
              >
                <Counter value={round.overall} duration={2.2} />
              </motion.p>
              {/* Side by side where there's room, as any lower's where the dog is */}
              <div className="flex flex-col items-center gap-2 sm:flex-row">
                <div className="flex items-center gap-1.5">
                  <p className="tabular rounded-full glass px-3 py-1 text-xs font-medium">
                    Out of 100, {forecast.source === "archive" ? "recorded" : "forecast"} from{" "}
                    {teeTime} to {finish.clock}
                    {finish.nextDay && " the next day"}
                  </p>
                  {forecast.source === "forecast" && forecast.zone && (
                    <CalendarButton settings={settings} zone={forecast.zone} />
                  )}
                </div>
                {better && (
                  <motion.button
                    key={`${shot} ${better.cell.time}`}
                    type="button"
                    onClick={() => onChange({ teeTime: better.cell.time.slice(11, 16) })}
                    className="focus-ring tabular relative flex items-center gap-1 rounded-full bg-(--sun) px-3 py-1 text-xs font-bold text-(--ink) text-shadow-none after:absolute after:-inset-2"
                    // After the score's landed, as it's no use until you've seen what it beats
                    initial={still ? false : { opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ ...SPRUNG, delay: 2.6 }}
                  >
                    <span aria-hidden>
                      +{better.by} at {better.cell.time.slice(11, 16)}
                    </span>
                    <span className="sr-only">
                      Tee off at {better.cell.time.slice(11, 16)} instead, for {better.by} more
                      points
                    </span>
                    <ArrowRight className="size-3" aria-hidden />
                  </motion.button>
                )}
              </div>
            </>
          )}
          {!round && !failed && (
            <output aria-busy="true" className="mt-10 block text-7xl display">
              <span className="sr-only">Fetching the weather</span>
              <span className="scene-wait" aria-hidden>
                ···
              </span>
            </output>
          )}
        </div>

        {hours.length > 0 && (
          <div className="mt-auto flex w-full justify-center">
            <h2 className="sr-only">Hour by hour</h2>
            <HourChips
              hours={hours}
              at={lapse.at}
              panelId={panelId}
              playing={lapse.playing}
              onChoose={lapse.show}
              onPlay={() => {
                setGoes(goes + 1);
                lapse.play();
              }}
              onPause={lapse.pause}
            />
          </div>
        )}
      </section>

      {forecast && hour && (
        <motion.div
          key={panelId}
          initial={still ? false : { opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          transition={{ duration: 0.3, ease: EASE }}
          className="overflow-hidden bg-(--turf) px-3 pb-4 md:px-6 md:pb-6"
        >
          <div className="mx-auto max-w-3xl">
            <HourPanel
              hour={hour}
              score={scoreRound(
                summariseHour(forecast, { startHour: startHourOf(settings) }, lapse.at),
              )}
              // For all of it if it's for any of it, so that nothing underneath moves as the hours go by
              dark={hours.some((each) => lookOf(each, forecast).night > 0.5)}
              id={panelId}
            />
          </div>
        </motion.div>
      )}
    </>
  );
}
