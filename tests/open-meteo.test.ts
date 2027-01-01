import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { hourStamp } from "@/lib/forecast";
import { fetchOutlook, fetchRound } from "@/lib/open-meteo";

const NOW = new Date("2026-09-26T09:00:00Z");
/** A day it never gets to. */
const DRY = "never";
const COURSE = { latitude: 56.34, longitude: -2.8 };

/** Answers the way the service does: every hour of the days it's asked for, and when the sun's up on each. */
function answer(url: URL, rainOn: string, frostOn: string) {
  const [from = "", to = ""] = ["start_date", "end_date"].map((key) => url.searchParams.get(key));
  const days: string[] = [];
  for (let day = from ?? ""; day <= (to ?? ""); day = hourStamp(day, 24).slice(0, 10)) {
    days.push(day);
  }
  const time = days.flatMap((day) => Array.from({ length: 24 }, (_, hour) => hourStamp(day, hour)));
  const all = (value: number) => time.map(() => value);
  return {
    timezone: "Europe/London",
    utc_offset_seconds: 3600,
    hourly: {
      time,
      temperature_2m: all(15),
      wind_speed_10m: all(8),
      cloud_cover: all(20),
      precipitation: time.map((at) => (at.startsWith(rainOn) ? 2 : 0)),
      et0_fao_evapotranspiration: all(0),
      // It stops short, the way it does a week ahead
      soil_temperature_0cm: time.map((at) => {
        if (at >= "2026-10-03") return null;
        return at.startsWith(frostOn) && at.slice(11) < "08:00" ? -3 : 3;
      }),
    },
    daily: {
      time: days,
      // A minute later every day, so each says which it is
      sunrise: days.map((day) => `${day}T07:${day.slice(8)}`),
      sunset: days.map((day) => `${day}T19:${day.slice(8)}`),
    },
  };
}

function addressOf(asked: Parameters<typeof fetch>[0] | undefined): URL {
  if (typeof asked !== "string") throw new TypeError("It's asked for by its address");
  return new URL(asked);
}

describe("asking for the weather", () => {
  const service = vi.fn<typeof fetch>();
  let rainOn = DRY;
  let frostOn = DRY;

  beforeEach(() => {
    rainOn = DRY;
    frostOn = DRY;
    vi.useFakeTimers({ now: NOW });
    vi.stubGlobal("fetch", service);
    service.mockImplementation((url) =>
      Promise.resolve(Response.json(answer(addressOf(url), rainOn, frostOn))),
    );
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const round = { ...COURSE, date: "2026-09-28", startHour: 13, length: 4 };

  it("knows a round's been rained on before it starts", async () => {
    expect((await fetchRound(round)).hours[0]?.ground).toBe(0);
    rainOn = "2026-09-27";
    expect((await fetchRound(round)).hours[0]?.ground).toBeGreaterThan(20);
  });

  it("knows the ground's still frozen from the night, when it's mild by the time it's played", async () => {
    frostOn = round.date;
    const early = await fetchRound({ ...round, startHour: 8 });
    expect(early.hours.map(({ turf }) => turf)).toEqual([0, 0, 0, 3]);
    expect(early.hours.every(({ temperature, turfGiven }) => temperature === 15 && turfGiven)).toBe(
      true,
    );
  });

  it("goes by the air, and says so, past the end of what's forecast for the ground", async () => {
    const { hours } = await fetchRound({ ...round, date: "2026-10-05" });
    expect(hours[0]).toMatchObject({ turf: 15, turfGiven: false });
  });

  it("gives the hours and the sun of the day that's played, and none of the days before", async () => {
    const { hours, sunrise, sunset } = await fetchRound(round);
    expect(hours.map(({ time }) => time.slice(0, 13))).toEqual(
      ["13", "14", "15", "16"].map((hour) => `2026-09-28T${hour}`),
    );
    expect([sunrise, sunset]).toEqual(["2026-09-28T07:28", "2026-09-28T19:28"]);
  });

  it("starts the fortnight today, and not when the rain it remembers did", async () => {
    rainOn = "2026-09-25";
    const { days, hours } = await fetchOutlook({ ...COURSE, days: 14 }, undefined, NOW);
    expect(days).toHaveLength(14);
    expect(days[0]).toEqual({
      date: "2026-09-26",
      sunrise: "2026-09-26T07:26",
      sunset: "2026-09-26T19:26",
    });
    expect(hours[0]?.time).toBe("2026-09-26T00:00");
    expect(hours[0]?.ground).toBeGreaterThan(20);
  });

  it("doesn't ask the archive for days from before it starts", async () => {
    await fetchRound({ ...round, date: "1940-01-02" });
    const asked = addressOf(service.mock.lastCall?.[0]);
    expect(asked.searchParams.get("start_date")).toBe("1940-01-01");
  });
});
