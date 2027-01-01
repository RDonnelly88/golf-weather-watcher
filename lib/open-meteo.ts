import { addDays, differenceInCalendarDays, format, parseISO, subDays } from "date-fns";
import { z } from "zod";

import type { Variation } from "@/lib/certainty";
import { CERTAINTY, FORECAST } from "@/lib/config";
import {
  lastDay,
  roundHours,
  type HourlyReading,
  type RoundForecast,
  type RoundRequest,
  type OutlookForecast,
} from "@/lib/forecast";
import { turfOf } from "@/lib/frost";
import { DAYS_BEFORE, groundOf } from "@/lib/ground";

/**
 * Open-Meteo, which is free, needs no key and asks for no attribution beyond
 * the licence. Called from the route handler rather than the browser, so the
 * query is built in one place and the response is validated before anything
 * renders it.
 */

const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive";
const ENSEMBLE_URL = "https://ensemble-api.open-meteo.com/v1/ensemble";

/**
 * What each model can be asked for.
 *
 * Reanalysis has no notion of a probability — it is a record of what happened,
 * so the chance of rain was either nought or a hundred — and carries neither
 * UV index nor visibility. Asking for them turns the whole request into an
 * error rather than an omission, so the two lists differ. It has the top few
 * inches of soil, but not the surface, which is the bit that freezes.
 */
const COMMON_HOURLY = [
  "temperature_2m",
  "apparent_temperature",
  "relative_humidity_2m",
  "dew_point_2m",
  "pressure_msl",
  "wind_speed_10m",
  "wind_gusts_10m",
  "wind_direction_10m",
  "cloud_cover",
  "precipitation",
  "weather_code",
  "et0_fao_evapotranspiration",
];

const FORECAST_ONLY_HOURLY = [
  "precipitation_probability",
  "uv_index",
  "visibility",
  "soil_temperature_0cm",
];

const numbers = z.array(z.number().nullable());

const ResponseSchema = z.object({
  hourly: z.object({
    time: z.array(z.string()),
    temperature_2m: numbers,
    apparent_temperature: numbers.optional(),
    relative_humidity_2m: numbers.optional(),
    dew_point_2m: numbers.optional(),
    pressure_msl: numbers.optional(),
    wind_speed_10m: numbers,
    wind_gusts_10m: numbers.optional(),
    wind_direction_10m: numbers.optional(),
    cloud_cover: numbers,
    precipitation: numbers.optional(),
    weather_code: numbers.optional(),
    et0_fao_evapotranspiration: numbers.optional(),
    precipitation_probability: numbers.optional(),
    uv_index: numbers.optional(),
    visibility: numbers.optional(),
    soil_temperature_0cm: numbers.optional(),
  }),
  daily: z
    .object({
      time: z.array(z.string()).optional(),
      sunrise: z.array(z.string()).optional(),
      sunset: z.array(z.string()).optional(),
    })
    .optional(),
  utc_offset_seconds: z.number().optional(),
  timezone: z.string().optional(),
});

type Parsed = z.infer<typeof ResponseSchema>;

const ErrorSchema = z.object({ reason: z.string() });

/** Thrown for anything the caller could sensibly report to the reader. */
export class ForecastError extends Error {}

/**
 * Which model holds the day.
 *
 * The forecast endpoint keeps a few days of the recent past; beyond that only
 * the archive has it. The archive runs several days behind the present, which
 * is why the two overlap rather than meeting at today.
 */
export function sourceFor(date: string, today = new Date()): "forecast" | "archive" {
  const daysAway = differenceInCalendarDays(parseISO(date), today);
  return daysAway < -FORECAST.archiveOlderThanDays ? "archive" : "forecast";
}

function reading(
  time: string,
  index: number,
  hourly: z.infer<typeof ResponseSchema>["hourly"],
  course: Pick<HourlyReading, "ground" | "turf" | "turfGiven">,
): HourlyReading {
  const at = (values: (number | null)[] | undefined): number | null => values?.[index] ?? null;

  const temperature = at(hourly.temperature_2m) ?? 0;
  const windSpeed = at(hourly.wind_speed_10m) ?? 0;
  const visibilityMetres = at(hourly.visibility);

  return {
    time,
    temperature,
    // Apparent temperature is the one that decides what you wear, so falling
    // back to the dry-bulb reading is a last resort rather than a default.
    feelsLike: at(hourly.apparent_temperature) ?? temperature,
    humidity: at(hourly.relative_humidity_2m) ?? 0,
    dewPoint: at(hourly.dew_point_2m),
    pressure: at(hourly.pressure_msl) ?? 0,
    windSpeed,
    windGust: at(hourly.wind_gusts_10m),
    windDirection: at(hourly.wind_direction_10m) ?? 0,
    cloudCover: at(hourly.cloud_cover) ?? 0,
    rainfall: at(hourly.precipitation) ?? 0,
    rainChance: at(hourly.precipitation_probability),
    uvIndex: at(hourly.uv_index),
    visibility: visibilityMetres === null ? null : visibilityMetres / 1000,
    ...course,
    code: at(hourly.weather_code) ?? 0,
  };
}

/** As far back as the ground remembers, or as the archive does. */
function daysBefore(date: string): string {
  const from = format(subDays(parseISO(date), DAYS_BEFORE), "yyyy-MM-dd");
  return from < FORECAST.archiveFrom ? FORECAST.archiveFrom : from;
}

/**
 * One request to whichever model holds the days asked for.
 *
 * Everything about talking to Open-Meteo is here — which endpoint, which
 * variables, which units — so a second kind of question is a second way of
 * reading the answer rather than a second copy of the query.
 */
async function fetchHourly(
  request: {
    latitude: number;
    longitude: number;
    startDate: string;
    endDate: string;
    source: "forecast" | "archive";
  },
  signal?: AbortSignal,
): Promise<Parsed> {
  const params = new URLSearchParams({
    latitude: String(request.latitude),
    longitude: String(request.longitude),
    hourly: [...COMMON_HOURLY, ...(request.source === "forecast" ? FORECAST_ONLY_HOURLY : [])].join(
      ",",
    ),
    daily: "sunrise,sunset",
    // And the days before, for how wet it's left the place
    start_date: daysBefore(request.startDate),
    end_date: request.endDate,
    // Local to the course, which is the only clock a tee time means anything on.
    timezone: "auto",
    wind_speed_unit: "mph",
  });

  const response = await fetch(
    `${request.source === "archive" ? ARCHIVE_URL : FORECAST_URL}?${params}`,
    { signal, headers: { accept: "application/json" } },
  );

  const body: unknown = await response.json();

  if (!response.ok) {
    const parsed = ErrorSchema.safeParse(body);
    throw new ForecastError(
      parsed.success ? parsed.data.reason : "The weather service is unavailable.",
    );
  }

  const parsed = ResponseSchema.safeParse(body);
  if (!parsed.success) {
    throw new ForecastError("The weather service sent something unreadable.");
  }

  return parsed.data;
}

/** Every hour in the response, keyed by its local timestamp. */
function readings(hourly: Parsed["hourly"]): Map<string, HourlyReading> {
  const ground = groundOf(
    hourly.time.map((_, index) => ({
      rain: hourly.precipitation?.[index] ?? null,
      drying: hourly.et0_fao_evapotranspiration?.[index] ?? null,
    })),
  );
  const surface = hourly.soil_temperature_0cm;
  // Only some of the forecasts do the ground, and they don't go as far ahead
  const turf = turfOf(hourly.temperature_2m.map((air, index) => surface?.[index] ?? air));
  return new Map(
    hourly.time.map((time, index) => [
      time,
      reading(time, index, hourly, {
        ground: ground.at(index) ?? null,
        turf: turf.at(index) ?? null,
        turfGiven: typeof surface?.[index] === "number",
      }),
    ]),
  );
}

/** When the sun's up on a day, out of however many there are in the response. */
function sunOn(date: string, daily: Parsed["daily"]) {
  const index = daily?.time?.indexOf(date) ?? -1;
  return { sunrise: daily?.sunrise?.[index] ?? null, sunset: daily?.sunset?.[index] ?? null };
}

/**
 * The hours of one round, from whichever model holds the day.
 *
 * The response is asked for whole days and then narrowed to the round by
 * matching timestamps, so a round that runs past midnight keeps every hour of
 * itself.
 */
export async function fetchRound(
  request: RoundRequest,
  signal?: AbortSignal,
): Promise<RoundForecast> {
  const source = sourceFor(request.date);
  const data = await fetchHourly(
    {
      latitude: request.latitude,
      longitude: request.longitude,
      startDate: request.date,
      endDate: lastDay(request),
      source,
    },
    signal,
  );

  const byTime = readings(data.hourly);
  const hours = roundHours(request).flatMap((time) => {
    const found = byTime.get(time);
    return found ? [found] : [];
  });

  if (hours.length === 0) {
    // Nothing fabricated in place of an answer: a made-up round reads exactly
    // like a real one and there is no way for the reader to tell.
    throw new ForecastError("No weather is available for that date and time.");
  }

  return {
    hours,
    ...sunOn(request.date, data.daily),
    source,
    zone: data.timezone ?? null,
  };
}

/**
 * A run of whole days at one place, for the outlook.
 *
 * Always the forecast model: the week ahead is the only week it is asked
 * about. There's a day's more weather than there are days, for a round that
 * goes past midnight on the last of them.
 */
export async function fetchOutlook(
  request: { latitude: number; longitude: number; days: number },
  signal?: AbortSignal,
  today = new Date(),
): Promise<OutlookForecast> {
  const start = format(today, "yyyy-MM-dd");
  const data = await fetchHourly(
    {
      latitude: request.latitude,
      longitude: request.longitude,
      startDate: start,
      endDate: format(addDays(today, request.days), "yyyy-MM-dd"),
      source: "forecast",
    },
    signal,
  );

  const days = (data.daily?.time ?? [])
    .filter((date) => date >= start)
    .slice(0, request.days)
    .map((date) => ({ date, ...sunOn(date, data.daily) }));

  if (days.length === 0) {
    throw new ForecastError("No outlook is available for that course.");
  }

  return {
    days,
    hours: [...readings(data.hourly).values()].filter(({ time }) => time >= start),
    utcOffsetSeconds: data.utc_offset_seconds ?? 0,
  };
}

/** What varies between the forecasts, and what the page calls it. */
const VARIES = {
  temperature_2m: "temperature",
  apparent_temperature: "feelsLike",
  wind_speed_10m: "windSpeed",
  wind_gusts_10m: "windGust",
  cloud_cover: "cloudCover",
  precipitation: "rainfall",
} as const satisfies Record<string, keyof Variation>;

const EnsembleSchema = z.object({
  hourly: z.object({ time: z.array(z.string()) }).catchall(numbers),
});

/**
 * The same days again from each of a run of forecasts, every one started off from slightly different weather.
 *
 * They come back as a column each: `precipitation`, then `precipitation_member01` and so on.
 */
export async function fetchVariations(
  request: { latitude: number; longitude: number; days: number },
  signal?: AbortSignal,
): Promise<Map<string, Variation>[]> {
  const params = new URLSearchParams({
    latitude: String(request.latitude),
    longitude: String(request.longitude),
    hourly: Object.keys(VARIES).join(","),
    models: CERTAINTY.model,
    forecast_days: String(request.days + 1),
    timezone: "auto",
    wind_speed_unit: "mph",
  });
  const response = await fetch(`${ENSEMBLE_URL}?${params}`, {
    signal,
    headers: { accept: "application/json" },
  });
  const parsed = EnsembleSchema.safeParse(await response.json());
  if (!response.ok || !parsed.success) {
    throw new ForecastError("How sure the forecast is isn't available.");
  }

  const { time, ...columns } = parsed.data.hourly;
  const members = new Set(Object.keys(columns).map((name) => name.match(/_member\d+$/)?.[0] ?? ""));

  return [...members].map((member) => {
    const hours = time.flatMap((at, index): [string, Variation][] => {
      const values = Object.entries(VARIES).flatMap(([column, name]) => {
        const value = columns[`${column}${member}`]?.[index] ?? null;
        return value === null ? [] : [[name, value] as const];
      });
      // Without all of them it'd be half this forecast and half the main one
      return values.length === Object.keys(VARIES).length ? [[at, Object.fromEntries(values)]] : [];
    });
    return new Map(hours);
  });
}
