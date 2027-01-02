import { describe, expect, it } from "vitest";

import { summariseRound, type HourlyReading } from "@/lib/forecast";
import { scoreRound } from "@/lib/scoring";
import { signOf, usualSky } from "@/lib/signs";

function hour(at: number, overrides: Partial<HourlyReading> = {}): HourlyReading {
  return {
    time: `2026-09-26T${at}:00`,
    temperature: 18,
    feelsLike: 18,
    humidity: 60,
    dewPoint: 10,
    pressure: 1020,
    windSpeed: 5,
    windGust: 8,
    windDirection: 250,
    cloudCover: 10,
    rainfall: 0,
    rainChance: 0,
    uvIndex: 3,
    visibility: 20,
    ground: 0,
    turf: 12,
    turfGiven: true,
    code: 0,
    ...overrides,
  };
}

/** A round from ten o'clock, or whenever, with the sun down at eight. */
function signFor(overrides: Partial<HourlyReading>[], startHour = 10) {
  const hours = overrides.map((each, i) => hour(startHour + i, each));
  const sun = { sunrise: "2026-09-26T07:00", sunset: "2026-09-26T20:00" };
  const conditions = summariseRound({ hours, ...sun }, { startHour, length: hours.length });
  return signOf(scoreRound(conditions), conditions, hours);
}
const allRound = (overrides: Partial<HourlyReading>) => [overrides, overrides, overrides];

describe("what's drawn on a square", () => {
  it("is the sky when there's nothing wrong", () => {
    expect(signFor(allRound({}))).toEqual({ kind: "clear", trouble: null });
  });

  it("is never the sun on a round that's freezing", () => {
    const frozen = { temperature: 0, turf: 0, feelsLike: -4, code: 0 };
    expect(signFor(allRound(frozen))).toEqual({ kind: "cold", trouble: "the cold" });
  });

  it.each([
    ["the heat", "hot", { temperature: 38, feelsLike: 41 }],
    ["the wet ground", "soggy", { ground: 40 }],
    ["the wind", "windy", { windSpeed: 32, windGust: 45 }],
    ["the fog", "fog", { visibility: 0.1, code: 45 }],
    ["the thunder", "thunderstorm", { code: 95 }],
    ["the snow", "snow", { rainfall: 3, rainChance: 100, code: 75 }],
  ])("says when it's %s", (trouble, kind, weather) => {
    expect(signFor(allRound(weather))).toEqual({ kind, trouble });
  });

  it("is the rain, even when it's only the last hour that gets it", () => {
    const downpour = { rainfall: 9, rainChance: 100, code: 65, cloudCover: 100 };
    expect(signFor([{}, {}, downpour])).toEqual({ kind: "rain", trouble: "the rain" });
  });

  it("is the light when that runs out", () => {
    expect(signFor(allRound({}), 18)).toEqual({ kind: "dusk", trouble: "the light going" });
  });

  it("picks the worst when there's plenty wrong", () => {
    const grim = { temperature: 6, feelsLike: 5, windSpeed: 17, windGust: 24 };
    expect(signFor(allRound({ ...grim, rainfall: 4, rainChance: 100, code: 63 })).kind).toBe(
      "rain",
    );
    expect(signFor(allRound({ ...grim, feelsLike: -6, temperature: -2 })).kind).toBe("cold");
  });
});

describe("the sky of a round", () => {
  it("is the one there's most of, and not just the first", () => {
    const hours = [hour(10, { code: 0 }), hour(11, { code: 3 }), hour(12, { code: 3 })];
    expect(usualSky(hours)?.kind).toBe("cloudy");
    expect(usualSky([])).toBeNull();
  });
});
