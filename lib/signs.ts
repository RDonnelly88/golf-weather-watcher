import type { HourlyReading } from "@/lib/forecast";
import { toneFor, type RoundConditions, type RoundScore } from "@/lib/scoring";
import { describeSky, type Sky, type SkyKind } from "@/lib/weather-codes";

/**
 * The one picture that stands for a whole round.
 *
 * A good round gets its sky. Any other gets whatever's costing it the most, so that a red square never has a sun on it
 * without saying why.
 */

/** What can spoil a round that isn't a sky. */
export type Spoiler = "cold" | "hot" | "windy" | "dusk" | "soggy";

export type Sign = {
  kind: SkyKind | Spoiler;
  /** What's wrong, in a few words. Null when nothing is. */
  trouble: string | null;
};

/** Either side of this, it's the cold or the heat that's the trouble. °C */
const MILD = 18;

const WET = new Set<SkyKind>(["drizzle", "rain", "snow", "thunderstorm"]);

/** The sky there's most of. The earliest, if it's a draw. */
export function usualSky(hours: HourlyReading[]): Sky | null {
  const skies = hours.map((hour) => describeSky(hour.code));
  const share = (sky: Sky) => skies.filter(({ kind }) => kind === sky.kind).length;
  return skies.toSorted((a, b) => share(b) - share(a)).at(0) ?? null;
}

/** What's falling when it's at its worst. */
function wettest(hours: HourlyReading[]): SkyKind {
  const worst = hours.toSorted((a, b) => b.rainfall - a.rainfall).at(0);
  const kind = worst && describeSky(worst.code).kind;
  return kind && WET.has(kind) ? kind : "rain";
}

export function signOf(
  score: RoundScore,
  conditions: Pick<RoundConditions, "feelsLike">,
  hours: HourlyReading[],
): Sign {
  if (toneFor(score.overall) === "good") {
    return { kind: usualSky(hours)?.kind ?? "cloudy", trouble: null };
  }

  switch (score.worst) {
    case "temperature":
      return conditions.feelsLike < MILD
        ? { kind: "cold", trouble: "the cold" }
        : { kind: "hot", trouble: "the heat" };
    case "frost":
      return { kind: "cold", trouble: "the frost" };
    case "ground":
      return { kind: "soggy", trouble: "the wet ground" };
    case "wind":
      return { kind: "windy", trouble: "the wind" };
    case "daylight":
      return { kind: "dusk", trouble: "the light going" };
    case "rain": {
      const kind = wettest(hours);
      return { kind, trouble: kind === "snow" ? "the snow" : "the rain" };
    }
    case "cloud":
      return { kind: "cloudy", trouble: "the cloud" };
    case "thunder":
      return { kind: "thunderstorm", trouble: "the thunder" };
    case "fog":
      return { kind: "fog", trouble: "the fog" };
  }
}
