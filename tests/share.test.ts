import { describe, expect, it } from "vitest";

import type { HourlyReading } from "@/lib/forecast";
import { backdropOf, readRound, roundQuery, whenOf } from "@/lib/share";

const ROUND = {
  course: { name: "St Andrews, Scotland", latitude: 56.3398, longitude: -2.7967 },
  date: "2026-09-26",
  teeTime: "13:30",
  length: 4,
};
const read = (query: string) => readRound(Object.fromEntries(new URLSearchParams(query)));

describe("a round as a link", () => {
  it("comes back as it went", () => {
    expect(read(roundQuery(ROUND))).toEqual(ROUND);
  });

  it("survives a name with everything in it", () => {
    const course = { ...ROUND.course, name: "Ål & Søn's #1 = 50% off?" };
    expect(read(roundQuery({ ...ROUND, course }))?.course.name).toBe(course.name);
  });

  it.each([
    ["nothing at all", ""],
    ["a place off the map", roundQuery(ROUND).replace("56.3398", "156")],
    ["a day there isn't", roundQuery(ROUND).replace("2026-09-26", "2026-02-31")],
    ["a time there isn't", roundQuery(ROUND).replace("13%3A30", "25%3A00")],
    ["a round nobody plays", roundQuery(ROUND).replace("hours=4", "hours=40")],
  ])("is no round at all with %s", (_, query) => {
    expect(read(query)).toBeNull();
  });

  it("says when it is", () => {
    expect(whenOf(ROUND)).toBe("Sat 26 Sep, 13:30 to 17:30");
    expect(whenOf({ ...ROUND, teeTime: "22:00" })).toBe("Sat 26 Sep, 22:00 to 02:00");
  });
});

describe("what goes behind it", () => {
  const SUN = { sunrise: "2026-09-26T07:00", sunset: "2026-09-26T19:00" };
  const hour = (at: number, overrides: Partial<HourlyReading> = {}): HourlyReading => ({
    time: `2026-09-26T${at}:00`,
    temperature: 16,
    feelsLike: 15,
    humidity: 60,
    dewPoint: 9,
    pressure: 1015,
    windSpeed: 8,
    windGust: 12,
    windDirection: 270,
    cloudCover: 20,
    rainfall: 0,
    rainChance: 5,
    uvIndex: 3,
    visibility: 20,
    ground: 2,
    turf: 12,
    turfGiven: true,
    code: 1,
    ...overrides,
  });

  it("goes by the sky and the score", () => {
    const fine = [hour(13), hour(14), hour(15)];
    const grey = fine.map((each) => ({ ...each, cloudCover: 90 }));
    expect(backdropOf(fine, SUN, 90)).toBe("fine-good");
    expect(backdropOf(grey, SUN, 60)).toBe("grey-fair");
  });

  it("has it raining if it rains at all", () => {
    expect(backdropOf([hour(13), hour(14, { rainfall: 1, code: 61 })], SUN, 30)).toBe("wet-poor");
  });

  it("is only dark when most of it is", () => {
    expect(backdropOf([hour(21), hour(22)], SUN, 0)).toBe("dark-poor");
    expect(backdropOf([hour(17), hour(18), hour(21)], SUN, 40)).toBe("fine-poor");
  });
});
