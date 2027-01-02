/**
 * The scoring model, pure and tested.
 *
 * One round of golf, one number out of a hundred. Four weather factors are weighted against each other for a base
 * score. Whatever's worst then comes off it if it's bad enough, because sunshine doesn't make up for a gale. Daylight
 * multiplies what's left, and so do thunder, fog, frost and a wet course when there are any.
 *
 * Every factor carries the curve it was read off, and the score carries each step of the sum. That's what lets the page
 * show why it said 70, and it means the numbers are written down once.
 */

/** The three colours a score is ever drawn in. */
export type Tone = "good" | "fair" | "poor";

export type FactorKey = "temperature" | "wind" | "rain" | "cloud" | "daylight";

/** A reading and what it scores. Everything between two of them is on the straight line joining them. */
type Point = readonly [at: number, score: number];

/** A score read off a curve, with everything it takes to draw it. */
export type Slope<Key = FactorKey | HazardKey> = {
  key: Key;
  label: string;
  score: number;
  /** The measurement this score came from, formatted for display. */
  reading: string;
  /** Where that is on the curve. Null when it wasn't known. */
  at: number | null;
  curve: readonly Point[];
  /** What the curve's readings are in. */
  unit: string;
  /** Anything that happened to the reading or the score on the way. */
  note?: string;
};

export type FactorScore = Slope<FactorKey>;

export type HazardKey = "thunder" | "fog" | "frost" | "ground";

type Hazard = Omit<Slope<HazardKey>, "score" | "curve"> & {
  /** What's left of the score after it, as a share. */
  times: number;
  /** Out of a hundred, like everybody else's. Null for thunder, which there either is or there isn't. */
  curve: readonly Point[] | null;
};

export type RoundScore = {
  /** The four weather factors added up, and nothing else. */
  base: number;
  /** What the worst of them takes off again. Null when none's bad enough to. */
  drag: { key: FactorKey; label: string; points: number; under: number } | null;
  /** Only the ones there are. */
  hazards: Hazard[];
  overall: number;
  /** What's costing it the most. There's always one, however good the round. */
  worst: FactorKey | HazardKey;
  factors: FactorScore[];
};

/**
 * Minutes from midnight, because the sun sets at 19:52 rather than in the
 * seven o'clock hour, and a round ending at 19:30 is either inside the light
 * or not. `end` may exceed a day's worth when a round runs past midnight.
 */
export type DaylightWindow = {
  start: number;
  end: number;
  sunrise: number;
  sunset: number;
};

export type RoundConditions = {
  /** Mean over the round, °C. What a thermometer says. */
  temperature: number;
  /** Mean over the round, °C. What it's like to stand in. */
  feelsLike: number;
  /** Mean over the round, mph. */
  windSpeed: number;
  /** The strongest gust in the round, mph. */
  windGust: number;
  /** Mean over the round, %. */
  cloudCover: number;
  /** Total across the round, mm. */
  rainfall: number;
  /** Mean over the round, %. */
  rainChance: number;
  /** How far you can see in each hour of the round, in km. Null where nobody said. */
  sight: (number | null)[];
  /** What the course is already holding at the first tee, mm. Null when it isn't known. */
  ground: number | null;
  /** How cold the ground is in each hour, in °C. Null where nobody said. */
  turf: (number | null)[];
  /** Whether that's from a forecast of the ground, or the air's is standing in for it. */
  turfGiven: boolean;
  /** Whether there's thunder in any of it. */
  thunder: boolean;
  /** Absent when the forecast carried no sunrise and sunset. */
  daylight?: DaylightWindow;
};

/**
 * What each factor is worth.
 *
 * Rain leads because it is the one that sends people home. Temperature and
 * wind matter about equally — Scotland supplies plenty of both — and cloud is
 * a matter of enjoyment rather than playability, so it carries least.
 */
export const WEIGHTS = {
  rain: 0.35,
  temperature: 0.25,
  wind: 0.25,
  cloud: 0.15,
} as const;

/** Above this a score reads as good, below the second as poor. */
const TONE_THRESHOLDS = { good: 75, fair: 50 } as const;

export function toneFor(score: number): Tone {
  if (score >= TONE_THRESHOLDS.good) return "good";
  if (score >= TONE_THRESHOLDS.fair) return "fair";
  return "poor";
}

/**
 * Five steps of a score, for anything that has to say how good a number is in
 * colour alone.
 *
 * Finer than `toneFor`, and deliberately nested inside it: one and two are
 * both poor, three is fair, four and five are both good. A grid coloured on
 * this scale and a bar coloured on that one can never disagree about which
 * side of the line a score falls.
 */
export type HeatBand = 1 | 2 | 3 | 4 | 5;

const HEAT_THRESHOLDS: { under: number; band: HeatBand }[] = [
  { under: 25, band: 1 },
  { under: TONE_THRESHOLDS.fair, band: 2 },
  { under: TONE_THRESHOLDS.good, band: 3 },
  { under: 90, band: 4 },
  { under: Infinity, band: 5 },
];

export function heatBand(score: number): HeatBand {
  return HEAT_THRESHOLDS.find((step) => score < step.under)?.band ?? 5;
}

/**
 * What each reading's worth.
 *
 * Curves rather than bands, so a tenth of a degree is never worth more than a tenth of a degree. Temperature's by what
 * it feels like, which in Scotland is a few degrees under what it is.
 */
const CURVES = {
  temperature: [
    [-5, 0],
    [0, 20],
    [5, 46],
    [10, 74],
    [14, 94],
    [17, 100],
    [22, 100],
    [26, 86],
    [30, 62],
    [35, 30],
    [40, 0],
  ],
  wind: [
    [0, 100],
    [5, 95],
    [10, 76],
    [15, 48],
    [20, 26],
    [25, 12],
    [32, 0],
  ],
  rain: [
    [0, 100],
    [0.2, 90],
    [0.5, 80],
    [1, 66],
    [2, 46],
    [4, 24],
    [7, 8],
    [10, 0],
  ],
  cloud: [
    [0, 100],
    [25, 94],
    [50, 76],
    [75, 54],
    [100, 32],
  ],
  // The share of the round there's light for. Half a round isn't half as good as a round
  daylight: [
    [0, 0],
    [50, 25],
    [75, 60],
    [90, 88],
    [100, 100],
  ],
} as const satisfies Record<FactorKey, readonly Point[]>;

/** Gusts this far over the wind are only what wind does. Past that, this share of the rest counts as more wind. */
const GUST = { allowed: 8, share: 0.5 } as const;

/** What's lost off the rain's score when it's certain, and in proportion when it's only likely. */
const CHANCE = 0.15;

/** Under this a factor's bad enough to spoil the others, and every point it's under by comes off again. */
const SPOILS_UNDER = 40;

/** Minutes either side of sunrise and sunset that are light, but not yet light enough. */
const HALF_LIGHT = { minutes: 60, atTheEdge: 0.6 } as const;

/** One flash and everybody's off the course. */
const THUNDER = 0.25;

/** What's left of the score by how far you can see, in km. */
const SIGHT: readonly Point[] = [
  [0, 0.2],
  [0.2, 0.4],
  [0.5, 0.7],
  [1, 1],
];

/** And by how cold the ground is. Frozen greens are usually shut ones. */
const FROST: readonly Point[] = [
  [-4, 0.4],
  [-1, 0.6],
  [0, 0.75],
  [2, 1],
];

/** And by how much water's in the course, in mm. A bit's no bother, and a lot of it's casual water and shut greens. */
const GROUND: readonly Point[] = [
  [5, 1],
  [10, 0.95],
  [20, 0.8],
  [35, 0.55],
  [50, 0.4],
];

/** Reads a curve. Off either end, it's whatever the end is. */
export function along(curve: readonly Point[], at: number): number {
  const next = curve.findIndex(([x]) => x >= at);
  const to = curve.at(next);
  if (next <= 0 || !to) return (next === 0 ? to : curve.at(-1))?.[1] ?? 0;

  const from = curve.at(next - 1) ?? to;
  return from[1] + ((to[1] - from[1]) * (at - from[0])) / (to[0] - from[0]);
}

const mean = (values: number[]) =>
  values.length === 0 ? 0 : values.reduce((total, value) => total + value, 0) / values.length;

export function scoreTemperature(feelsLike: number, temperature: number): FactorScore {
  return {
    key: "temperature",
    label: "Temperature",
    score: Math.round(along(CURVES.temperature, feelsLike)),
    reading: `Feels like ${feelsLike.toFixed(1)}°C`,
    at: feelsLike,
    curve: CURVES.temperature,
    unit: "°C",
    note: `It's ${temperature.toFixed(1)}°C, scored on what it feels like`,
  };
}

export function scoreWind(windSpeed: number, windGust: number): FactorScore {
  const extra = GUST.share * Math.max(0, windGust - windSpeed - GUST.allowed);
  const felt = windSpeed + extra;

  return {
    key: "wind",
    label: "Wind",
    score: Math.round(along(CURVES.wind, felt)),
    reading: `${windSpeed.toFixed(1)} mph`,
    at: felt,
    curve: CURVES.wind,
    unit: " mph",
    note:
      extra > 0
        ? `Gusting to ${Math.round(windGust)} mph, so it's scored as ${felt.toFixed(1)}`
        : undefined,
  };
}

/** What falls over the whole round, and then how likely it is. A dry round that might not be is still a risk. */
export function scoreRain(rainfall: number, rainChance: number): FactorScore {
  const fallen = along(CURVES.rain, rainfall);
  const score = Math.round(fallen * (1 - (CHANCE * rainChance) / 100));
  const lost = Math.round(fallen) - score;

  return {
    key: "rain",
    label: "Rain",
    score,
    reading: `${rainfall > 0 ? `${rainfall.toFixed(1)} mm` : "Dry"}, ${Math.round(rainChance)}% chance`,
    at: rainfall,
    curve: CURVES.rain,
    unit: " mm",
    note: lost > 0 ? `Less ${lost} for a ${Math.round(rainChance)}% chance of it` : undefined,
  };
}

export function scoreCloud(cloudCover: number): FactorScore {
  return {
    key: "cloud",
    label: "Cloud",
    score: Math.round(along(CURVES.cloud, cloudCover)),
    reading: `${Math.round(cloudCover)}% cover`,
    at: cloudCover,
    curve: CURVES.cloud,
    unit: "%",
  };
}

/** How light it is at a minute of the day, from nought to one. */
function lightAt(minute: number, { sunrise, sunset }: DaylightWindow): number {
  const inside = Math.min(minute - sunrise, sunset - minute);
  if (inside < 0) return 0;
  const risen = Math.min(1, inside / HALF_LIGHT.minutes);
  return HALF_LIGHT.atTheEdge + (1 - HALF_LIGHT.atTheEdge) * risen;
}

/** How much of a stretch of the day there's light for, from nought to one. */
export function lightOver(window: DaylightWindow): number {
  // Far enough north, the sun goes down after midnight, and its time's a small number on the next day's clock
  const sunset = window.sunset < window.sunrise ? window.sunset + 1440 : window.sunset;
  const day = { ...window, sunset };
  const minutes = Array.from({ length: window.end - window.start }, (_, i) => window.start + i);
  // A round that goes past midnight can come out into the next morning
  return mean(minutes.map((m) => Math.max(lightAt(m, day), lightAt(m - 1440, day))));
}

/** When the forecast carries no sunrise, daylight can't count for or against. */
const DAYLIGHT_UNKNOWN = 85;

function clock(minutes: number): string {
  const wrapped = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function scoreDaylight(window?: DaylightWindow): FactorScore {
  const share = window ? lightOver(window) * 100 : null;

  return {
    key: "daylight",
    label: "Daylight",
    score: share === null ? DAYLIGHT_UNKNOWN : Math.round(along(CURVES.daylight, share)),
    reading: window
      ? `Light from ${clock(window.sunrise)} to ${clock(window.sunset)}`
      : "Sunrise and sunset unknown",
    at: share,
    curve: CURVES.daylight,
    unit: "% of the round",
  };
}

/** A curve of shares, as scores. */
const outOfHundred = (curve: readonly Point[]): Point[] =>
  curve.map(([at, share]) => [at, Math.round(share * 100)]);

function hazardsOf({ thunder, sight, ground, turf, turfGiven }: RoundConditions): Hazard[] {
  const seen = mean(sight.map((km) => (km === null ? 1 : along(SIGHT, km))));
  const known = sight.filter((km) => km !== null);
  const cold = turf.filter((degrees) => degrees !== null);
  const frozen = mean(cold.map((degrees) => along(FROST, degrees)));
  const range = [...new Set([Math.min(...cold), Math.max(...cold)].map((at) => at.toFixed(1)))];
  const all: Hazard[] = [
    {
      key: "thunder",
      label: "Thunder",
      times: thunder ? THUNDER : 1,
      reading: "Forecast",
      at: null,
      curve: null,
      unit: "",
      note: "One flash and everybody's off the course",
    },
    {
      key: "fog",
      label: "Fog",
      times: sight.length === 0 ? 1 : seen,
      reading: `Down to ${Math.min(...known).toFixed(1)} km`,
      // There's only the one place to put a flag when it's the same all round
      at: new Set(sight).size === 1 ? (known.at(0) ?? null) : null,
      curve: outOfHundred(SIGHT),
      unit: " km",
      note: "How far you can see, scored an hour at a time and averaged",
    },
    {
      key: "frost",
      label: "Frost",
      times: cold.length === 0 ? 1 : frozen,
      reading: `${range.join(" to ")}°C ${turfGiven ? "at the ground" : "in the air"}`,
      // It only ever goes one way, so there's one place on it that scores what the hours came to
      at: along(
        FROST.map(([degrees, share]) => [share, degrees]),
        frozen,
      ),
      curve: outOfHundred(FROST),
      unit: "°C",
      note: turfGiven
        ? "Scored an hour at a time and averaged. Ground that froze overnight stays at nought until it's thawed"
        : "Scored an hour at a time and averaged. It goes by the air, as there's no forecast of the ground",
    },
    {
      key: "ground",
      label: "Wet course",
      times: ground === null ? 1 : along(GROUND, ground),
      reading: `${(ground ?? 0).toFixed(0)} mm in the ground`,
      at: ground,
      curve: outOfHundred(GROUND),
      unit: " mm",
      note: "What's left of the last five days' rain, once it's had time to drain and dry",
    },
  ];
  // To two places, which is what's shown, so that the sum on the page adds up
  const hazards = all
    .map((hazard) => ({ ...hazard, times: Math.round(hazard.times * 100) / 100 }))
    .filter((hazard) => hazard.times < 1);

  // Water that's frozen isn't lying about, so the ground's marked down for one or the other
  const underfoot = hazards
    .filter(({ key }) => key === "frost" || key === "ground")
    .toSorted((a, b) => a.times - b.times);
  return hazards.filter((hazard) => hazard !== underfoot.at(1));
}

/** The sum itself, from the factors to the number. */
function addUp(factors: FactorScore[], hazards: Hazard[]) {
  const scoreOf = (key: FactorKey) => factors.find((factor) => factor.key === key)?.score ?? 100;

  const base =
    scoreOf("temperature") * WEIGHTS.temperature +
    scoreOf("wind") * WEIGHTS.wind +
    scoreOf("rain") * WEIGHTS.rain +
    scoreOf("cloud") * WEIGHTS.cloud;

  // Not the cloud: a grey day's a grey day, and nobody ever went home because of one
  const drags = factors.filter(
    ({ key }) => key === "rain" || key === "wind" || key === "temperature",
  );
  const worst = drags.toSorted((a, b) => a.score - b.score).at(0);
  const points = Math.max(0, SPOILS_UNDER - (worst?.score ?? 100));

  const left = [scoreOf("daylight") / 100, ...hazards.map((hazard) => hazard.times)];
  return {
    base,
    drag:
      worst && points > 0
        ? { key: worst.key, label: worst.label, points, under: SPOILS_UNDER }
        : null,
    total: left.reduce((score, times) => score * times, Math.max(0, base - points)),
  };
}

/**
 * What's doing the most damage: whichever would bring a perfect round down the furthest all by itself.
 *
 * Going by itself, rather than by what the score would be without it, still has an answer when there's enough wrong
 * that putting any one thing right wouldn't help.
 */
function worstOf(factors: FactorScore[], hazards: Hazard[]): FactorKey | HazardKey {
  const alone = [
    // Something nobody knows can't be the trouble
    ...factors
      .filter((factor) => factor.at !== null)
      .map((factor) => ({ key: factor.key, leaves: addUp([factor], []).total })),
    ...hazards.map((hazard) => ({ key: hazard.key, leaves: addUp([], [hazard]).total })),
  ];
  return alone.toSorted((a, b) => a.leaves - b.leaves).at(0)?.key ?? "cloud";
}

/** The whole round, scored. */
export function scoreRound(conditions: RoundConditions): RoundScore {
  // The order they're shown in
  const factors = [
    scoreRain(conditions.rainfall, conditions.rainChance),
    scoreTemperature(conditions.feelsLike, conditions.temperature),
    scoreWind(conditions.windSpeed, conditions.windGust),
    scoreCloud(conditions.cloudCover),
    scoreDaylight(conditions.daylight),
  ];
  const hazards = hazardsOf(conditions);
  const { base, drag, total } = addUp(factors, hazards);

  return {
    base,
    drag,
    hazards,
    overall: Math.round(total),
    worst: worstOf(factors, hazards),
    factors,
  };
}
