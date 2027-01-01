/** Days from one new moon to the next, on average. */
const MONTH = 29.530588853;
/** One that's known about: 6 January 2000, at 18:14. */
const A_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const DAY = 86_400_000;

/**
 * How far through its month the moon is: nought's new, a half's full, and it's nearly new again by one.
 *
 * Takes a local time at the course. Which zone that's in moves it by half a day at the very most, which nobody could see.
 */
export function moonAt(time: string): number {
  const months = (Date.parse(`${time}:00Z`) - A_NEW_MOON) / DAY / MONTH;
  return months - Math.floor(months);
}

/** The lit part of a moon this big, as somebody in the northern half of the world sees it. */
export function litMoon(phase: number, radius: number): string {
  const waning = phase > 0.5;
  const age = waning ? 1 - phase : phase;
  const edge = Math.abs(Math.cos(2 * Math.PI * age)) * radius;
  // Down the lit side, and back up the line between light and dark, which bows one way in a crescent and the other after
  const down = waning ? 0 : 1;
  const up = age < 0.25 ? 1 - down : down;
  return `M0 ${-radius} A${radius} ${radius} 0 0 ${down} 0 ${radius} A${edge.toFixed(2)} ${radius} 0 0 ${up} 0 ${-radius} Z`;
}

/** What it's called, and how far through its month it stops being called that. */
const NAMES = [
  [0.035, "New"],
  [0.215, "Waxing crescent"],
  [0.285, "First quarter"],
  [0.465, "Waxing gibbous"],
  [0.535, "Full"],
  [0.715, "Waning gibbous"],
  [0.785, "Last quarter"],
  [0.965, "Waning crescent"],
] as const;

export function moonName(phase: number): string {
  return NAMES.find(([until]) => phase < until)?.[1] ?? "New";
}
