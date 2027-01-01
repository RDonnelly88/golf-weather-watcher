import { describe, expect, it } from "vitest";

import { certaintyOf, type Variation } from "@/lib/certainty";
import type { HourlyReading, OutlookForecast } from "@/lib/forecast";

const DATE = "2026-06-01";
const stamp = (at: number) => `${DATE}T${String(at).padStart(2, "0")}:00`;
const HOURS = Array.from({ length: 24 }, (_, at) => at);

const FORECAST: OutlookForecast = {
  utcOffsetSeconds: 0,
  days: [{ date: DATE, sunrise: `${DATE}T05:00`, sunset: `${DATE}T21:00` }],
  hours: HOURS.map((at): HourlyReading => ({
    time: stamp(at),
    temperature: 17,
    feelsLike: 17,
    humidity: 60,
    dewPoint: 10,
    pressure: 1020,
    windSpeed: 5,
    windGust: 8,
    windDirection: 250,
    cloudCover: 20,
    rainfall: 0,
    rainChance: 5,
    uvIndex: 3,
    visibility: 20,
    ground: 2,
    turf: 12,
    turfGiven: true,
    code: 1,
  })),
};

/** Ten forecasts, which each have it raining at three by a different amount. */
const split = (rain: (member: number) => number): Map<string, Variation>[] =>
  Array.from(
    { length: 10 },
    (_, member) =>
      new Map(
        HOURS.map((at) => [stamp(at), at === 15 ? { rainfall: rain(member) } : { windSpeed: 5 }]),
      ),
  );

const ranges = (variations: Map<string, Variation>[]) =>
  certaintyOf(FORECAST, variations, 2, new Date(`${DATE}T00:30:00Z`));

describe("how sure it is", () => {
  it("is sure when they all say the same", () => {
    const [low, high] = ranges(split(() => 2))[stamp(14)];
    expect(low).toBe(high);
  });

  it("isn't when they don't, but only for the rounds it matters to", () => {
    const all = ranges(split((member) => member));
    expect(all[stamp(14)][1] - all[stamp(14)][0]).toBeGreaterThan(30);
    expect(all[stamp(10)][1]).toBe(all[stamp(10)][0]);
  });

  it("isn't when they can't agree whether the ground's frozen", () => {
    const chilly = { ...FORECAST, hours: FORECAST.hours.map((hour) => ({ ...hour, turf: 1 })) };
    const apart = [13, 15, 16, 17, 17, 17, 18, 19, 20, 21].map(
      (temperature) => new Map(HOURS.map((at) => [stamp(at), { temperature }])),
    );
    const [low, high] =
      certaintyOf(chilly, apart, 2, new Date(`${DATE}T00:30:00Z`))[stamp(10)] ?? [];
    expect(high - low).toBeGreaterThan(10);
  });

  it("isn't swung by one of them", () => {
    const [low, high] = ranges(split((member) => (member === 3 ? 20 : 0)))[stamp(14)];
    expect(high - low).toBe(0);
  });

  it("says nothing about the dark, or about a round they don't reach the end of", () => {
    const short = split(() => 0).map((hours) => new Map([...hours].slice(0, 15)));
    expect(ranges(short)).toHaveProperty([stamp(13)]);
    expect(ranges(short)).not.toHaveProperty([stamp(14)]);
    expect(ranges(split(() => 0))).not.toHaveProperty([stamp(22)]);
  });
});
