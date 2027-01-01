/**
 * How frozen the course is.
 *
 * Ground that's frozen stays at nought until it's had the warmth to thaw it, which is why the greens can still be shut
 * an hour after the frost's gone off your car. So the cold that goes in overnight is kept count of, and has to come
 * back out before the ground's let above freezing.
 */

/** How much quicker it thaws than it froze, with the sun on top of it and the warmer soil underneath. */
const THAWS = 3;

/** How cold the ground is in each hour, in °C. Null where nobody said. */
export function turfOf(hours: (number | null)[]): (number | null)[] {
  /** In degrees below nought, for an hour each. */
  let cold = 0;
  return hours.map((surface) => {
    if (surface === null) return null;
    if (surface <= 0) {
      cold -= surface;
      return surface;
    }
    const thawing = cold > 0;
    cold = Math.max(0, cold - surface * THAWS);
    return thawing ? 0 : surface;
  });
}
