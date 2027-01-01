"use client";

import { TriangleAlert } from "lucide-react";

import HandicapCard from "@/components/handicap/HandicapCard";
import OutlookGrid from "@/components/outlook/OutlookGrid";
import RoundHero from "@/components/round/RoundHero";
import ScoreParts from "@/components/score/ScoreParts";
import { useFavouriteCourses } from "@/hooks/useFavouriteCourses";
import { useHandicap } from "@/hooks/useHandicap";
import { useRoundSettings } from "@/hooks/useRoundSettings";
import { summariseRound } from "@/lib/forecast";
import { betterTime, scoreOutlook } from "@/lib/outlook";
import { useCertainty, useForecast, useOutlook } from "@/lib/queries";
import { startHourOf } from "@/lib/round";
import { scoreRound } from "@/lib/scoring";

/**
 * The one page.
 *
 * The round and its score at the top, in a picture of the weather it'd be played in. Then the fortnight, what made
 * the score, and what you'd need to shoot. Nothing's fetched until the browser has said what day it is, and the score's
 * worked out from the forecast on every render rather than kept beside it, so the two can't disagree.
 */
export default function RoundPage() {
  const { settings, ready, update } = useRoundSettings();
  const favourites = useFavouriteCourses();
  const handicap = useHandicap();
  const { data: forecast, error } = useForecast(settings, ready);
  const outlook = useOutlook(settings.course, ready);

  const startHour = startHourOf(settings);
  const { length } = settings;
  const conditions = forecast && summariseRound(forecast, { startHour, length });
  const round = conditions ? scoreRound(conditions) : null;

  const certainty = useCertainty(settings.course, length, ready);
  const set = { date: settings.date, startHour, length };
  const days = outlook.data ? scoreOutlook(outlook.data, new Date(), length) : [];

  return (
    <main>
      <RoundHero
        settings={settings}
        favourites={favourites}
        onChange={update}
        forecast={forecast}
        round={round}
        better={round && betterTime(days, set)}
        failed={error !== null}
      />

      <div className="page-container space-y-12 md:space-y-20">
        {error && (
          <div role="alert" className="flex items-start gap-3 rounded-2xl bg-surface p-5">
            <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-poor" aria-hidden />
            <div>
              <h2 className="section-title">No score for that round</h2>
              <p className="pretty mt-1 text-sm text-muted-foreground">{error.message}</p>
            </div>
          </div>
        )}

        {conditions && round && <ScoreParts round={round} conditions={conditions} />}

        {outlook.isPending && !outlook.error && <div className="sheen h-[36rem] rounded-2xl" />}

        {outlook.data && (
          <OutlookGrid
            forecast={outlook.data}
            days={days}
            certainty={certainty.data}
            round={set}
            latitude={settings.course.latitude}
            onChoose={(choice) => {
              update(choice);
              // The round's at the top of the page and this is further down it, so choosing an hour has to take you to
              // what it changed, or it looks as though nothing happened
              const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
            }}
          />
        )}

        {/* Nothing to do with the weather: it needs a course and your own numbers, and neither waits on a forecast */}
        {handicap.ready && <HandicapCard course={settings.course} handicap={handicap} />}
        <footer className="text-center text-sm text-muted-foreground">
          Weather by{" "}
          <a className="underline underline-offset-2" href="https://open-meteo.com/">
            Open-Meteo
          </a>
          . Course search ©{" "}
          <a
            className="underline underline-offset-2"
            href="https://www.openstreetmap.org/copyright"
          >
            OpenStreetMap contributors
          </a>
          .
        </footer>
      </div>
    </main>
  );
}
