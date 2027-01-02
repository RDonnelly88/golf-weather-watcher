import Counter from "@/components/Counter";
import { SHORT_NAMES } from "@/components/score/FactorDial";
import { ScoreBar } from "@/components/score/ScoreBar";
import { TONE } from "@/components/score/tone";
import { cn } from "@/lib/cn";
import {
  CHILL_DEGREES,
  MUGGY_DEW_POINT,
  POOR_VISIBILITY_KM,
  UV_SUNSCREEN,
  pressureNote,
  uvBand,
} from "@/lib/comfort";
import type { HourlyReading } from "@/lib/forecast";
import { goingOf } from "@/lib/ground";
import { moonAt, moonName } from "@/lib/moon";
import { toneFor, type RoundScore } from "@/lib/scoring";
import { describeSky } from "@/lib/weather-codes";
import { compassPoint } from "@/lib/wind";

function Fact({
  term,
  aside,
  children,
}: {
  term: string;
  /** Only when there's something to say about the figure. */
  aside?: string | false;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{term}</dt>
      <dd className="tabular mt-0.5 text-lg leading-tight font-semibold">{children}</dd>
      {aside && <dd className="text-xs text-muted-foreground">{aside}</dd>}
    </div>
  );
}

/** A figure that runs up or down to the next hour's. */
function Running({ value }: { value: number }) {
  return <Counter value={Math.round(value)} from={Math.round(value)} duration={0.6} />;
}

/** Everything known about one hour of the round, and what it'd score if the whole round was like it. */
export default function HourPanel({
  hour,
  score,
  dark,
  id,
}: {
  hour: HourlyReading;
  score: RoundScore;
  /** The sun's down for some of the round, so the moon matters. */
  dark: boolean;
  id: string;
}) {
  const frozen = hour.turf !== null && hour.turf <= 0;
  const uv = hour.uvIndex === null ? null : uvBand(hour.uvIndex);

  return (
    <div id={id} className="rounded-2xl bg-surface p-4 md:p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="tabular section-title">
          {hour.time.slice(11, 16)}, {describeSky(hour.code).label.toLowerCase()}
        </h3>
        <p
          className={cn(
            "tabular shrink-0 rounded-full px-3 py-1 text-sm font-bold transition-colors duration-500",
            TONE[toneFor(score.overall)].block,
          )}
        >
          <Running value={score.overall} /> this hour
        </p>
      </div>
      <dl className="mt-3 grid grid-cols-5 gap-x-2 sm:gap-x-3">
        {score.factors.map((factor) => (
          <div
            key={factor.key}
            className="flex min-w-0 flex-wrap items-baseline justify-between gap-y-1 text-xs"
          >
            <dt className="text-muted-foreground">{SHORT_NAMES[factor.key]}</dt>
            <dd className="tabular font-bold">
              <Running value={factor.score} />
            </dd>
            <dd className="w-full" aria-hidden>
              <ScoreBar score={factor.score} />
            </dd>
          </div>
        ))}
      </dl>
      <dl className="mt-4 grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-5">
        <Fact
          term="Feels like"
          aside={hour.feelsLike < hour.temperature - CHILL_DEGREES && "Wind chill"}
        >
          <Running value={hour.feelsLike} />
          °C
        </Fact>
        <Fact term="Wind" aside={`From the ${compassPoint(hour.windDirection)}`}>
          <Running value={hour.windSpeed} /> mph
        </Fact>
        {hour.windGust !== null && (
          <Fact term="Gusts">
            <Running value={hour.windGust} /> mph
          </Fact>
        )}
        <Fact
          term="Rain"
          aside={hour.rainChance !== null && `${Math.round(hour.rainChance)}% chance`}
        >
          {hour.rainfall > 0 ? `${hour.rainfall.toFixed(1)} mm` : "Dry"}
        </Fact>
        <Fact term="Cloud">
          <Running value={hour.cloudCover} />%
        </Fact>
        <Fact term="Humidity">
          <Running value={hour.humidity} />%
        </Fact>
        {hour.dewPoint !== null && (
          <Fact term="Dew point" aside={hour.dewPoint > MUGGY_DEW_POINT && "Muggy"}>
            <Running value={hour.dewPoint} />
            °C
          </Fact>
        )}
        {uv && hour.uvIndex !== null && (
          <Fact
            term="UV"
            aside={hour.uvIndex >= UV_SUNSCREEN ? `${uv.label}, take sunscreen` : uv.label}
          >
            <span className={TONE[uv.tone].text}>{Math.round(hour.uvIndex)}</span>
          </Fact>
        )}
        {hour.visibility !== null && (
          <Fact term="Visibility" aside={hour.visibility < POOR_VISIBILITY_KM && "Poor"}>
            {Math.round(hour.visibility)} km
          </Fact>
        )}
        <Fact term="Pressure" aside={pressureNote(hour.pressure)}>
          <Running value={hour.pressure} /> hPa
        </Fact>
        {frozen ? (
          <Fact term="Underfoot" aside={hour.temperature > 0 && "Still to thaw"}>
            Frozen
          </Fact>
        ) : (
          hour.ground !== null && (
            <Fact
              term="Underfoot"
              aside={hour.ground >= 1 && `${Math.round(hour.ground)} mm still to drain`}
            >
              {goingOf(hour.ground)}
            </Fact>
          )
        )}
        {dark && <Fact term="Moon">{moonName(moonAt(hour.time))}</Fact>}
      </dl>
    </div>
  );
}
