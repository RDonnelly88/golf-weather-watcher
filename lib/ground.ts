/**
 * How wet the course is before anybody's teed off.
 *
 * A bucket with a hole in it. Rain goes in, the sun and the wind take some back out, and the rest drains away by half
 * every day. So a downpour last night's still there this morning, and one from last weekend isn't.
 */

/** How many days of weather it takes before what was in the bucket to begin with stops mattering. */
export const DAYS_BEFORE = 5;

/** What's left of it after an hour of draining. */
const DRAINED = 0.5 ** (1 / 24);

/** An hour's rain and what the air could dry out of wet grass, both in mm. Null when nobody said. */
type Hour = { rain: number | null; drying: number | null };

/**
 * What the ground's holding as each hour starts, in mm.
 *
 * Null from the first hour there's no rain given for, as a gap isn't a dry spell.
 */
export function groundOf(hours: Hour[]): (number | null)[] {
  let holding: number | null = 0;
  return hours.map(({ rain, drying }) => {
    const before = holding;
    holding =
      holding === null || rain === null
        ? null
        : Math.max(0, holding * DRAINED - (drying ?? 0)) + rain;
    return before;
  });
}

/** Racing's words for it, as they've been arguing about wet grass for longer than anybody. */
const GOING = [
  [1, "Firm"],
  [4, "Good"],
  [10, "Good to soft"],
  [20, "Soft"],
] as const;

export function goingOf(ground: number): string {
  return GOING.find(([under]) => ground < under)?.[1] ?? "Heavy";
}
