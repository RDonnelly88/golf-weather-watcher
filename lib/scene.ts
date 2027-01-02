import { minutesOfDay, type HourlyReading } from "@/lib/forecast";
import { moonAt } from "@/lib/moon";
import { heatBand, type HeatBand, type Tone } from "@/lib/scoring";
import { sunOverhead } from "@/lib/sun";
import { describeSky } from "@/lib/weather-codes";

/**
 * What the picture of the hole shows, worked out from the weather.
 *
 * Nothing in the picture is decoration where the weather has an answer: the sun is where it'd be at that hour, the
 * cloud is as thick as the forecast's, and the flag flies the way the wind's going. The drawing is in
 * `components/scene/`, and this is the part that can be tested.
 */

const MINUTES = {
  /** How long the light takes to go once the sun's down. */
  twilight: 50,
  /** How long the sky stays gold either side of sunrise and sunset. */
  golden: 150,
} as const;

/** Hourly rain, in mm, that each step of the drawing starts at. */
const SHOWER = { light: 0, steady: 0.5, heavy: 1.5 } as const;

/** What the ground has to be holding, in mm, before it's lying on top. */
const PUDDLES = { some: 10, most: 20 } as const;

/** When the golfer changes what they're wearing. */
const KIT = {
  bobbleBelow: 8,
  shortsFrom: 20,
  hatOffGust: 30,
  brollyOutGust: 30,
  flagOutWind: 22,
  /** These go by what it feels like. */
  scarfBelow: 4,
  shiverBelow: 0,
  iciclesBelow: -5,
} as const;

/** How cold the ground is when it starts going white, and when it's done. */
const FROST = { from: 2, full: -1 } as const;

export type Look = {
  /** Nought to one. */
  cloud: number;
  /** Nought is dry and three is coming down in sheets. */
  rain: 0 | 1 | 2 | 3;
  snow: boolean;
  fog: boolean;
  storm: boolean;
  /** mph */
  wind: number;
  /** mph */
  gust: number;
  /** Which way things blow across the picture, which looks north: one is to the right. */
  blowing: 1 | -1;
  /** °C */
  temperature: number;
  /** °C, in the wind. */
  feelsLike: number;
  /** How white the ground is. */
  frost: number;
  /** How far across the sky the sun is, nought at sunrise and one at sunset. Null once it's set. */
  sun: number | null;
  /** How far north it's overhead that day, in degrees, which is what makes it high or low. */
  overhead: number;
  /** Nought in daylight and one in the dark. */
  night: number;
  /** One as the sun touches the horizon, and nought well clear of it. */
  golden: number;
  /** How far through its month the moon is. */
  moon: number;
  /** How much water's lying about: none, some, or hardly a dry bit. */
  puddles: 0 | 1 | 2;
};

const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));

/** Nothing known yet, so nothing shown but mist. A sky drawn before the forecast lands would be a made-up one. */
export const MIST: Look = {
  cloud: 0,
  rain: 0,
  snow: false,
  fog: true,
  storm: false,
  wind: 4,
  gust: 4,
  blowing: 1,
  temperature: 14,
  feelsLike: 14,
  frost: 0,
  sun: null,
  overhead: 0,
  night: 0,
  golden: 0,
  moon: 0,
  puddles: 0,
};

function light(hour: HourlyReading, sunrise: string | null, sunset: string | null) {
  // Without a sunrise, call it midday rather than guess at a dusk
  if (!sunrise || !sunset) return { sun: 0.5, night: 0, golden: 0 };

  const up = minutesOfDay(sunrise);
  // Far enough north, the sun goes down after midnight, and its time's a small number on the next day's clock
  const down = minutesOfDay(sunset) + (sunset.slice(11) < sunrise.slice(11) ? 1440 : 0);
  // The middle of the hour stands for the whole of it
  const clock = minutesOfDay(hour.time) + 30;
  const now = clock + 1440 <= down ? clock + 1440 : clock;
  const outside = Math.max(up - now, now - down);
  const fromEdge = Math.min(Math.abs(now - up), Math.abs(now - down));

  return {
    sun: outside > 0 ? null : (now - up) / (down - up),
    night: clamp(outside / MINUTES.twilight),
    golden: clamp(1 - fromEdge / MINUTES.golden),
  };
}

/** What's lying on the course, unless it's frozen. */
function puddlesOn(ground: number, surface: number): Look["puddles"] {
  if (surface <= 0 || ground < PUDDLES.some) return 0;
  return ground >= PUDDLES.most ? 2 : 1;
}

function shower(rainfall: number, wet: boolean): Look["rain"] {
  if (rainfall >= SHOWER.heavy) return 3;
  if (rainfall >= SHOWER.steady) return 2;
  return rainfall > SHOWER.light || wet ? 1 : 0;
}

export function lookOf(
  hour: HourlyReading,
  { sunrise, sunset }: { sunrise: string | null; sunset: string | null },
): Look {
  const { kind } = describeSky(hour.code);
  const snow = kind === "snow";
  const surface = hour.turf ?? hour.temperature;

  return {
    cloud: clamp(hour.cloudCover / 100),
    rain: snow ? 0 : shower(hour.rainfall, ["drizzle", "rain", "thunderstorm"].includes(kind)),
    snow,
    fog: kind === "fog",
    storm: kind === "thunderstorm",
    wind: hour.windSpeed,
    gust: hour.windGust ?? hour.windSpeed,
    // Reported as where it comes from, so a westerly blows to the right
    blowing: Math.sin((hour.windDirection * Math.PI) / 180) > 0 ? -1 : 1,
    temperature: hour.temperature,
    feelsLike: hour.feelsLike,
    frost: snow ? 1 : clamp((FROST.from - surface) / (FROST.from - FROST.full)),
    moon: moonAt(hour.time),
    overhead: sunOverhead(hour.time),
    puddles: puddlesOn(hour.ground ?? 0, surface),
    ...light(hour, sunrise, sunset),
  };
}

/** How far the flag hangs, in degrees: straight out in a strong wind and down the pole in none. */
export function flagDroop(wind: number): number {
  return Math.round(66 * (1 - clamp(wind / KIT.flagOutWind)));
}

export type Kit = {
  hat: "cap" | "bobble" | "gone";
  brolly: "up" | "inside out" | null;
  shades: boolean;
  shorts: boolean;
  /** And a coat for the dog. */
  scarf: boolean;
  shivering: boolean;
  icicles: boolean;
  torch: boolean;
};

/** What goes behind white writing: darker once the ground's white as well. */
export const glassOn = ({ frost }: Look) => `rgb(6 28 44 / ${0.42 + frost * 0.22})`;

/** What you'd want to be wearing. */
export function kitFor(look: Look): Kit {
  const cold = look.temperature < KIT.bobbleBelow;
  const wet = look.rain > 0 || look.snow;
  const dark = look.night > 0.5;

  return {
    // A bobble hat's pulled down over the ears, so only a cap gets away
    hat: cold ? "bobble" : look.gust >= KIT.hatOffGust ? "gone" : "cap",
    brolly: wet ? (look.gust >= KIT.brollyOutGust ? "inside out" : "up") : null,
    shades: look.sun !== null && look.cloud < 0.3 && !wet && !look.fog,
    shorts: look.temperature >= KIT.shortsFrom,
    scarf: look.feelsLike < KIT.scarfBelow,
    shivering: look.feelsLike < KIT.shiverBelow,
    icicles: look.feelsLike < KIT.iciclesBelow,
    torch: dark,
  };
}

/** `lost` is over the back and away. No score gets you there, only your own hands. */
export type Lie = "burn" | "bunker" | "fairway" | "green" | "hole" | "lost";

/** Where a ball finishes. `along` is the share of the way from the tee to the flag, and can be past it. */
export type Shot = { lie: Lie; along: number };

const LIES: Record<HeatBand, keyof typeof HAZARDS> = {
  1: "burn",
  2: "bunker",
  3: "fairway",
  4: "green",
  5: "green",
};

/** A score this good goes in. */
const HOLED = 97;

/** Where each part of the hole is, as a share of the way from the tee to the flag. */
export const HAZARDS = {
  burn: { from: 0.12, to: 0.25 },
  bunker: { from: 0.34, to: 0.49 },
  fairway: { from: 0.53, to: 0.72 },
  green: { from: 0.78, to: 0.97 },
} as const;

/** The scores that finish in each part, lowest and one past the highest. */
const SCORES = {
  burn: [0, 25],
  bunker: [25, 50],
  fairway: [50, 75],
  green: [75, HOLED],
} as const;

/**
 * Where a score's shot finishes.
 *
 * The better the score the nearer the flag, always: a higher score never finishes further away. The parts of the hole
 * change where the score's colour does, so the ball's never in a bunker under a green number.
 */
export function shotFor(score: number): Shot {
  if (score >= HOLED) return { lie: "hole", along: 1 };
  const lie = LIES[heatBand(score)];
  const [low, high] = SCORES[lie];
  const { from, to } = HAZARDS[lie];
  return { lie, along: from + ((to - from) * (score - low)) / (high - low) };
}

const OWN = {
  /** As far back as the club goes, in still air, as a share of the way to the flag. */
  full: 1.4,
  /** What each mph behind it or against it does to that. */
  wind: 0.008,
  shortest: 0.04,
  /** Either side of the flag that drops. */
  cup: 0.03,
  /** Past this it's through the back. */
  lost: 1.13,
} as const;

/**
 * Where a shot finishes when somebody's hit it themselves.
 *
 * `pull` is how far back they took it, from nought to one. The wind in the picture helps it along or holds it up, so the
 * same swing isn't the same shot an hour later.
 */
export function ownShot(pull: number, { wind, blowing }: Pick<Look, "wind" | "blowing">): Shot {
  const carry = clamp(pull) * OWN.full * (1 + wind * blowing * OWN.wind);
  const along = Math.max(OWN.shortest, carry);
  if (Math.abs(along - 1) <= OWN.cup) return { lie: "hole", along: 1 };
  if (along >= OWN.lost) return { lie: "lost", along };

  const inside = (lie: "burn" | "bunker") => along >= HAZARDS[lie].from && along <= HAZARDS[lie].to;
  if (inside("burn")) return { lie: "burn", along };
  if (inside("bunker")) return { lie: "bunker", along };
  return { lie: along >= HAZARDS.green.from ? "green" : "fairway", along };
}

/** A hundred and seventy yards, over water. */
const YARDS = 170;

/** How near the flag it finished, and what to say about it. */
export function resultOf({ lie, along }: Shot): { short: string; full: string } {
  if (lie === "hole") return { short: "It's in!", full: "In the hole" };
  if (lie === "lost") return { short: "Lost it", full: "Lost it, over the back" };
  // Anything that isn't in the hole's at least a yard from it
  const yards = Math.max(1, Math.round(Math.abs(1 - along) * YARDS));
  const away = `${yards} ${yards === 1 ? "yard" : "yards"}`;
  return {
    short: away,
    full: `${lie === "green" || lie === "fairway" ? "On" : "In"} the ${lie}, ${away} from the flag`,
  };
}

/** How anybody'd feel about it. */
export const FEELINGS: Record<Lie, Tone> = {
  burn: "poor",
  bunker: "poor",
  fairway: "fair",
  green: "good",
  hole: "good",
  lost: "poor",
};

/** How much of the trip is in the air. The rest is bounce and roll. */
const CARRY = 0.9;
/** The share of the time it takes to get there. */
const AIRBORNE = 0.72;

/**
 * The ball, part of the way through its shot.
 *
 * `time` runs from nought to one. Both answers are shares: `along` of the distance it goes in the end, and `up` of the
 * highest it gets. Water and sand stop a ball dead, so those are carried the whole way.
 */
export function ballAt(time: number, lie: Lie): { along: number; up: number } {
  const t = clamp(time);
  const stops = lie === "burn" || lie === "bunker";
  const carry = stops ? 1 : CARRY;

  if (t <= AIRBORNE) {
    const through = t / AIRBORNE;
    return { along: carry * through, up: 4 * through * (1 - through) };
  }
  if (stops) return { along: 1, up: 0 };

  const rolling = (t - AIRBORNE) / (1 - AIRBORNE);
  // One proper bounce and then along the ground
  const bounce = clamp(rolling / 0.45);
  return {
    along: carry + (1 - carry) * (1 - (1 - rolling) ** 2),
    up: bounce < 1 ? 0.5 * bounce * (1 - bounce) : 0,
  };
}
