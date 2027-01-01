import { getDayOfYear, parseISO } from "date-fns";

const RADIANS = Math.PI / 180;
/** How far the world leans, in degrees. */
const LEAN = 23.44;
/** The shortest day's this long before the new year. */
const SOLSTICE = 10;

/** How far north the sun's overhead that day, in degrees: 23 in June, and as far south in December. */
export function sunOverhead(time: string): number {
  const day = getDayOfYear(parseISO(time.slice(0, 10)));
  return -LEAN * Math.cos(((day + SOLSTICE) / 365.25) * 2 * Math.PI);
}

/**
 * How high the sun is, in degrees.
 *
 * `along` is how much of the day's gone, from nought at sunrise to one at sunset, which puts midday where it is at the
 * course rather than at twelve o'clock.
 */
export function sunHeight(along: number, overhead: number, latitude: number): number {
  const [here, there] = [latitude * RADIANS, overhead * RADIANS];
  // How far round the world turns between midday and sunset. All the way to midnight, where it doesn't set
  const half = Math.acos(Math.min(1, Math.max(-1, -Math.tan(here) * Math.tan(there))));
  const turned = (along - 0.5) * 2 * half;
  const height =
    Math.sin(here) * Math.sin(there) + Math.cos(here) * Math.cos(there) * Math.cos(turned);
  return Math.asin(Math.min(1, Math.max(-1, height))) / RADIANS;
}
