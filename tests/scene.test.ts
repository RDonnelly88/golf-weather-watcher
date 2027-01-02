import { describe, expect, it } from "vitest";

import type { HourlyReading } from "@/lib/forecast";
import { ballAt, flagDroop, kitFor, lookOf, ownShot, resultOf, shotFor } from "@/lib/scene";
import { toneFor } from "@/lib/scoring";

const SUN = { sunrise: "2026-09-26T07:00", sunset: "2026-09-26T19:00" };

function hour(at: number, overrides: Partial<HourlyReading> = {}): HourlyReading {
  return {
    time: `2026-09-26T${String(at).padStart(2, "0")}:00`,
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
  };
}

describe("the light", () => {
  it("has the sun overhead at midday and gone by night", () => {
    expect(lookOf(hour(12), SUN)).toMatchObject({ night: 0, golden: 0 });
    expect(lookOf(hour(12), SUN).sun).toBeCloseTo(0.46, 2);
    expect(lookOf(hour(22), SUN)).toMatchObject({ sun: null, night: 1, golden: 0 });
  });

  it("isn't dark yet where the sun goes down after midnight", () => {
    const late = { sunrise: "2026-06-21T03:00", sunset: "2026-06-22T00:30" };
    expect(lookOf(hour(22), late).night).toBe(0);
    expect(lookOf(hour(22), late).sun).toBeCloseTo(0.91, 2);
  });

  it("goes gold as the sun gets low", () => {
    expect(lookOf(hour(18), SUN).golden).toBeGreaterThan(0.5);
    expect(lookOf(hour(7), SUN).golden).toBeGreaterThan(0.5);
  });

  it("doesn't guess at a dusk it wasn't told about", () => {
    expect(lookOf(hour(22), { sunrise: null, sunset: null })).toMatchObject({ sun: 0.5, night: 0 });
  });
});

describe("the weather", () => {
  it("rains harder the more that falls", () => {
    const rain = (rainfall: number, code = 61) => lookOf(hour(12, { rainfall, code }), SUN).rain;
    expect([rain(0, 1), rain(0.2), rain(0.8), rain(2.4)]).toEqual([0, 1, 2, 3]);
  });

  it("snows instead of raining when it's snow", () => {
    expect(lookOf(hour(12, { rainfall: 1, code: 73 }), SUN)).toMatchObject({ rain: 0, snow: true });
  });

  it("blows a westerly to the right and an easterly to the left", () => {
    expect(lookOf(hour(12, { windDirection: 270 }), SUN).blowing).toBe(1);
    expect(lookOf(hour(12, { windDirection: 90 }), SUN).blowing).toBe(-1);
  });

  it("goes white when the air's freezing, whatever the wind feels like", () => {
    const frost = (overrides: Partial<HourlyReading>) => lookOf(hour(9, overrides), SUN).frost;
    expect(frost({ temperature: 0, turf: 5, feelsLike: -4 })).toBe(0);
    expect(frost({ temperature: 4, turf: 0 })).toBeCloseTo(0.67, 2);
    expect(frost({ turf: -3 })).toBe(1);
    expect(frost({ turf: 1.5, code: 73 })).toBe(1);
  });

  it("leaves water lying once the ground can't take any more", () => {
    const puddles = (ground: number | null) => lookOf(hour(12, { ground }), SUN).puddles;
    expect([puddles(null), puddles(4), puddles(12), puddles(30)]).toEqual([0, 0, 1, 2]);
  });

  it("has no puddles on ground that's frozen", () => {
    expect(lookOf(hour(12, { ground: 30, turf: 0 }), SUN).puddles).toBe(0);
    expect(lookOf(hour(12, { ground: 30, turf: null, temperature: -2 }), SUN).puddles).toBe(0);
  });

  it("flies the flag straighter the more it blows", () => {
    expect(flagDroop(0)).toBeGreaterThan(flagDroop(10));
    expect(flagDroop(10)).toBeGreaterThan(flagDroop(25));
    expect(flagDroop(40)).toBe(0);
  });
});

describe("what the golfer's wearing", () => {
  const kit = (at: number, overrides: Partial<HourlyReading>) =>
    kitFor(lookOf(hour(at, overrides), SUN));

  it("has shades on in the sun and shorts on in the heat", () => {
    expect(kit(13, { temperature: 24, cloudCover: 5, code: 0 })).toEqual({
      hat: "cap",
      brolly: null,
      shades: true,
      shorts: true,
      scarf: false,
      shivering: false,
      icicles: false,
      torch: false,
    });
  });

  it("has a brolly up in the rain, until it's too windy for one", () => {
    expect(kit(13, { rainfall: 1, code: 63 }).brolly).toBe("up");
    expect(kit(13, { rainfall: 1, code: 63, windGust: 44 }).brolly).toBe("inside out");
  });

  it("loses a cap to a gust, but not a bobble hat", () => {
    expect(kit(13, { windGust: 40 }).hat).toBe("gone");
    expect(kit(13, { windGust: 40, temperature: 3 }).hat).toBe("bobble");
  });

  it("wraps up by how cold the wind makes it", () => {
    const wrapped = (feelsLike: number) => {
      const { scarf, shivering, icicles } = kit(13, { temperature: 3, feelsLike });
      return [scarf, shivering, icicles];
    };
    expect(wrapped(6)).toEqual([false, false, false]);
    expect(wrapped(2)).toEqual([true, false, false]);
    expect(wrapped(-3)).toEqual([true, true, false]);
    expect(wrapped(-8)).toEqual([true, true, true]);
  });

  it("needs a torch in the dark", () => {
    expect(kit(22, {}).torch).toBe(true);
    expect(kit(13, {}).torch).toBe(false);
  });
});

describe("the shot", () => {
  const scores = Array.from({ length: 101 }, (_, score) => score);

  it("never finishes further from the flag for a better score", () => {
    const finishes = scores.map((score) => shotFor(score).along);
    expect(finishes).toEqual(finishes.toSorted((a, b) => a - b));
    expect(finishes.at(0)).toBeGreaterThan(0);
    expect(finishes.at(-1)).toBe(1);
  });

  it("finds trouble only under a poor score, and the green only under a good one", () => {
    for (const score of scores) {
      const { lie } = shotFor(score);
      expect(["burn", "bunker"].includes(lie)).toBe(toneFor(score) === "poor");
      expect(["green", "hole"].includes(lie)).toBe(toneFor(score) === "good");
    }
  });

  it("starts at the tee, goes up, and ends on the ground where it was going", () => {
    for (const lie of ["burn", "bunker", "fairway", "green", "hole"] as const) {
      expect(ballAt(0, lie)).toEqual({ along: 0, up: 0 });
      expect(ballAt(0.36, lie).up).toBeCloseTo(1, 1);
      expect(ballAt(1, lie)).toEqual({ along: 1, up: 0 });
    }
  });

  it("doesn't bounce out of water or sand", () => {
    expect(ballAt(0.8, "burn")).toEqual({ along: 1, up: 0 });
    expect(ballAt(0.8, "green").up).toBeGreaterThan(0);
  });
});

describe("a shot somebody's hit themselves", () => {
  const calm = { wind: 0, blowing: 1 } as const;

  it("goes further the further it's pulled back, and can go too far", () => {
    const lies = [0.13, 0.3, 0.45, 0.6, 0.72, 0.9].map((pull) => ownShot(pull, calm).lie);
    expect(lies).toEqual(["burn", "bunker", "fairway", "green", "hole", "lost"]);
  });

  it("is helped on by the wind and held up by it", () => {
    const along = (blowing: 1 | -1) => ownShot(0.6, { wind: 20, blowing }).along;
    expect(along(1)).toBeGreaterThan(ownShot(0.6, calm).along);
    expect(along(-1)).toBeLessThan(ownShot(0.6, calm).along);
  });

  it("can still be holed in a gale, either way", () => {
    for (const blowing of [1, -1] as const) {
      const pulls = Array.from({ length: 101 }, (_, i) => i / 100);
      const lies = pulls.map((pull) => ownShot(pull, { wind: 35, blowing }).lie);
      expect(lies).toContain("hole");
    }
  });

  it("says how near it got", () => {
    expect(resultOf({ lie: "green", along: 0.9 }).full).toBe(
      "On the green, 17 yards from the flag",
    );
    expect(resultOf({ lie: "burn", along: 0.2 }).full).toBe("In the burn, 136 yards from the flag");
    expect(resultOf({ lie: "hole", along: 1 }).full).toBe("In the hole");
  });
});
