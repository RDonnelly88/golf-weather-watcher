import { describe, expect, it } from "vitest";

import {
  WEIGHTS,
  along,
  lightOver,
  scoreCloud,
  scoreDaylight,
  scoreRain,
  scoreRound,
  scoreTemperature,
  scoreWind,
  toneFor,
  type RoundConditions,
} from "@/lib/scoring";

/** A pleasant afternoon, which each test then spoils in one way. */
function conditions(overrides: Partial<RoundConditions> = {}): RoundConditions {
  return {
    temperature: 17,
    feelsLike: 17,
    windSpeed: 6,
    windGust: 8,
    cloudCover: 15,
    rainfall: 0,
    rainChance: 5,
    sight: [20, 20, 20, 20],
    ground: 2,
    turf: [12, 12, 12, 12],
    turfGiven: true,
    thunder: false,
    daylight: { start: 13 * 60, end: 17 * 60, sunrise: 6 * 60, sunset: 20 * 60 },
    ...overrides,
  };
}

describe("reading a curve", () => {
  const curve = [
    [0, 100],
    [10, 50],
    [20, 0],
  ] as const;

  it("joins the points with straight lines", () => {
    expect([0, 5, 10, 15, 20].map((at) => along(curve, at))).toEqual([100, 75, 50, 25, 0]);
  });

  it("stays at the end when it's off the end", () => {
    expect(along(curve, -5)).toBe(100);
    expect(along(curve, 99)).toBe(0);
  });
});

describe("temperature", () => {
  it("scores the ideal range top", () => {
    expect(scoreTemperature(17, 18).score).toBe(100);
  });

  it("goes by what it feels like, and says what it is", () => {
    const biting = scoreTemperature(1, 7);
    expect(biting.score).toBeLessThan(scoreTemperature(7, 7).score);
    expect(biting.reading).toContain("1.0°C");
    expect(biting.note).toContain("7.0°C");
  });

  it("never turns a tenth of a degree into more than a point", () => {
    for (let at = -50; at < 400; at++) {
      const here = scoreTemperature(at / 10, 15).score;
      const next = scoreTemperature((at + 1) / 10, 15).score;
      expect(Math.abs(here - next)).toBeLessThanOrEqual(1);
    }
  });

  it("scores a heatwave below a mild day", () => {
    expect(scoreTemperature(32, 30).score).toBeLessThan(scoreTemperature(17, 17).score);
  });
});

describe("wind", () => {
  it("scores a still day top", () => {
    expect(scoreWind(0, 0).score).toBe(100);
  });

  it("counts a gust well over the wind as more wind", () => {
    expect(scoreWind(6, 20).score).toBe(scoreWind(9, 9).score);
    expect(scoreWind(6, 20).note).toContain("20 mph");
  });

  it("leaves a steady wind alone, however hard it blows", () => {
    expect(scoreWind(25, 30).score).toBe(scoreWind(25, 25).score);
    expect(scoreWind(25, 30).note).toBeUndefined();
  });
});

describe("rain", () => {
  it("scores a dry round that might not be below one that will", () => {
    expect(scoreRain(0, 0).score).toBe(100);
    expect(scoreRain(0, 60).score).toBeLessThan(scoreRain(0, 5).score);
  });

  it("doesn't fall off a cliff at the first drop", () => {
    expect(scoreRain(0, 40).score - scoreRain(0.1, 40).score).toBeLessThanOrEqual(5);
  });

  it("shades the amount by how likely it is", () => {
    const certain = scoreRain(0.3, 90);
    expect(certain.score).toBeLessThan(scoreRain(0.3, 10).score);
    expect(certain.note).toContain("90%");
  });

  it("keeps a downpour worse than a shower", () => {
    expect(scoreRain(8, 100).score).toBeLessThan(scoreRain(0.4, 100).score);
  });
});

describe("cloud", () => {
  it("scores a clear sky top and an overcast one bottom", () => {
    expect(scoreCloud(0).score).toBe(100);
    expect(scoreCloud(100).score).toBe(32);
  });
});

describe("daylight", () => {
  const day = { sunrise: 6 * 60, sunset: 20 * 60 };
  const from = (start: number, end: number) =>
    scoreDaylight({ ...day, start: start * 60, end: end * 60 }).score;

  it("scores the middle of the day top, and the dark nothing", () => {
    expect(from(13, 17)).toBe(100);
    expect(from(21, 23)).toBe(0);
  });

  it("loses more the later you finish", () => {
    const finishes = [19, 19.5, 20, 21, 22, 24].map((end) => from(end - 4, end));
    expect(finishes).toEqual(finishes.toSorted((a, b) => b - a));
    expect(new Set(finishes).size).toBe(finishes.length);
  });

  it("calls half a round in the light worse than half a round", () => {
    expect(from(18, 22)).toBeLessThan(50);
  });

  it("handles a round that runs past midnight", () => {
    // The window's in minutes past the midnight before, so one o'clock the next morning is 1500
    expect(from(22, 25)).toBe(0);
  });

  it("comes out into the next morning", () => {
    expect(from(28, 32)).toBe(from(4, 8));
  });

  it("has light until the sun goes down, even when that's after midnight", () => {
    // Reykjavik in June
    const midsummer = { sunrise: 2 * 60 + 55, sunset: 4 };
    expect(lightOver({ ...midsummer, start: 13 * 60, end: 17 * 60 })).toBe(1);
  });

  it("neither rewards nor punishes when the sun times are missing", () => {
    expect(scoreDaylight(undefined)).toMatchObject({ score: 85, at: null });
  });
});

describe("the round", () => {
  const overall = (overrides: Partial<RoundConditions> = {}) =>
    scoreRound(conditions(overrides)).overall;

  it("adds up: the four, less what the worst takes off, times everything else", () => {
    const rounds = [
      conditions(),
      conditions({ windSpeed: 24, windGust: 40 }),
      conditions({ thunder: true, sight: [0.3, 0.6, 2, 9], turf: [-2, 0, 1, 3], feelsLike: -3 }),
    ];
    for (const each of rounds) {
      const round = scoreRound(each);
      const score = Object.fromEntries(round.factors.map((f) => [f.key, f.score]));
      const sum =
        score.temperature * WEIGHTS.temperature +
        score.wind * WEIGHTS.wind +
        score.rain * WEIGHTS.rain +
        score.cloud * WEIGHTS.cloud -
        (round.drag?.points ?? 0);
      const times = round.hazards.reduce((all, h) => all * h.times, score.daylight / 100);
      expect(round.overall).toBe(Math.round(Math.max(0, sum) * times));
    }
  });

  it("reports every factor exactly once", () => {
    const keys = scoreRound(conditions()).factors.map((factor) => factor.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toContain("daylight");
  });

  it("scores a perfect afternoon high", () => {
    expect(overall()).toBeGreaterThan(90);
    expect(scoreRound(conditions())).toMatchObject({ drag: null, hazards: [] });
  });

  it.each([
    ["a gale", { windSpeed: 45, windGust: 60 }],
    ["a downpour", { rainfall: 20, rainChance: 100 }],
    ["a hard frost", { temperature: -5, feelsLike: -8, turf: [-5] }],
    ["thunder", { thunder: true }],
    ["a course that's under water", { ground: 60 }],
  ])("doesn't let sunshine make up for %s", (_, spoiled) => {
    expect(overall(spoiled)).toBeLessThan(50);
  });

  it("says which of them spoiled it", () => {
    expect(scoreRound(conditions({ windSpeed: 45, windGust: 60 })).drag).toEqual({
      key: "wind",
      label: "Wind",
      points: 40,
      under: 40,
    });
  });

  it("leaves a grey day alone, when that's all that's wrong with it", () => {
    expect(scoreRound(conditions({ cloudCover: 100 })).drag).toBeNull();
  });

  it("marks it down for fog and for frost, and doesn't when nobody said", () => {
    expect(scoreRound(conditions({ sight: [0.2, 0.2] })).hazards).toMatchObject([{ key: "fog" }]);
    expect(scoreRound(conditions({ turf: [0] })).hazards).toMatchObject([{ key: "frost" }]);
    expect(scoreRound(conditions({ sight: [null, null] })).hazards).toEqual([]);
  });

  it("carries the workings of whatever marks it down", () => {
    const spoiled = { sight: [0.5, 0.5], thunder: true };
    const frozen = scoreRound(conditions({ ...spoiled, turf: [1, 1] })).hazards;
    const wet = scoreRound(conditions({ ground: 20 })).hazards;
    const hazards = [...frozen, ...wet];
    for (const { at, curve, times } of hazards) {
      if (curve === null || at === null) continue;
      expect(Math.round(along(curve, at))).toBe(Math.round(times * 100));
    }
    expect(hazards.map(({ key, at }) => [key, at])).toEqual([
      ["thunder", null],
      ["fog", 0.5],
      ["frost", 1],
      ["ground", 20],
    ]);
  });

  it("goes by the ground for frost, however mild the air is, and says which it went by", () => {
    const frost = (turf: number[], turfGiven = true) =>
      scoreRound(conditions({ temperature: 5, turf, turfGiven })).hazards.at(0);
    expect(frost([0, 0, 4, 6])).toMatchObject({
      key: "frost",
      times: 0.88,
      reading: "0.0 to 6.0°C at the ground",
    });
    expect(frost([4, 4])).toBeUndefined();
    expect(frost([-1], false)?.reading).toBe("-1.0°C in the air");
  });

  it("doesn't pick one place on the hill for fog that comes and goes", () => {
    const fog = scoreRound(conditions({ sight: [0.3, 5] })).hazards.at(0);
    expect(fog).toMatchObject({ key: "fog", at: null, reading: "Down to 0.3 km" });
  });

  it("marks it down more the wetter the course is, and not at all for a bit of dew", () => {
    const at = (ground: number | null) => overall({ ground });
    expect(at(4)).toBe(at(0));
    expect(at(null)).toBe(at(0));
    expect(at(12)).toBeLessThan(at(0));
    expect(at(25)).toBeLessThan(at(12));
    expect(scoreRound(conditions({ ground: 25 })).hazards).toMatchObject([{ key: "ground" }]);
  });

  it("marks it down for frost or for the wet, whichever's worse, and never for both", () => {
    const keys = (spoiled: Partial<RoundConditions>) =>
      scoreRound(conditions(spoiled)).hazards.map(({ key }) => key);
    expect(keys({ turf: [-3], ground: 12 })).toEqual(["frost"]);
    expect(keys({ turf: [1], ground: 40 })).toEqual(["ground"]);
    expect(overall({ turf: [-3], ground: 12 })).toBe(overall({ turf: [-3] }));
    expect(keys({ turf: [0], ground: 23 })).toHaveLength(1);
  });

  it("wipes out the weather when the round is played in the dark", () => {
    const daylight = { start: 22 * 60, end: 26 * 60, sunrise: 6 * 60, sunset: 20 * 60 };
    expect(overall({ daylight })).toBe(0);
  });
});

describe("tone", () => {
  it("colours a score by how good it is", () => {
    expect(toneFor(80)).toBe("good");
    expect(toneFor(60)).toBe("fair");
    expect(toneFor(20)).toBe("poor");
  });
});
