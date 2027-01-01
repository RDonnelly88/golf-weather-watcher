import { TONE } from "@/components/score/tone";
import {
  CHILL_DEGREES,
  MUGGY_DEW_POINT,
  POOR_VISIBILITY_KM,
  UV_SUNSCREEN,
  pressureNote,
  uvBand,
} from "@/lib/comfort";
import type { HourlyReading } from "@/lib/forecast";
import { moonAt, moonName } from "@/lib/moon";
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

/** Everything known about one hour of the round. */
export default function HourPanel({
  hour,
  dark,
  id,
}: {
  hour: HourlyReading;
  /** The sun's down, so it's the moon that matters. */
  dark: boolean;
  id: string;
}) {
  const uv = hour.uvIndex === null ? null : uvBand(hour.uvIndex);

  return (
    <div id={id} className="rounded-2xl bg-surface p-4 md:p-5">
      <h3 className="tabular section-title">
        {hour.time.slice(11, 16)}, {describeSky(hour.code).label.toLowerCase()}
      </h3>
      <dl className="mt-4 grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-5">
        <Fact
          term="Feels like"
          aside={hour.feelsLike < hour.temperature - CHILL_DEGREES && "Wind chill"}
        >
          {Math.round(hour.feelsLike)}°C
        </Fact>
        <Fact term="Wind" aside={`From the ${compassPoint(hour.windDirection)}`}>
          {Math.round(hour.windSpeed)} mph
        </Fact>
        {hour.windGust !== null && <Fact term="Gusts">{Math.round(hour.windGust)} mph</Fact>}
        <Fact
          term="Rain"
          aside={hour.rainChance !== null && `${Math.round(hour.rainChance)}% chance`}
        >
          {hour.rainfall > 0 ? `${hour.rainfall.toFixed(1)} mm` : "Dry"}
        </Fact>
        <Fact term="Cloud">{Math.round(hour.cloudCover)}%</Fact>
        <Fact term="Humidity">{Math.round(hour.humidity)}%</Fact>
        {hour.dewPoint !== null && (
          <Fact term="Dew point" aside={hour.dewPoint > MUGGY_DEW_POINT && "Muggy"}>
            {Math.round(hour.dewPoint)}°C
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
          {Math.round(hour.pressure)} hPa
        </Fact>
        {dark && <Fact term="Moon">{moonName(moonAt(hour.time))}</Fact>}
      </dl>
    </div>
  );
}
