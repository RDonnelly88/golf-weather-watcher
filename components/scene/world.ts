import { HAZARDS, type Lie } from "@/lib/scene";

/**
 * The drawing's own measurements.
 *
 * It's always this tall, and as wide as the screen needs, so a phone and a desktop see the same golfer and a
 * different amount of coast. Everything across it is worked out from that width.
 */
export const TALL = 400;
/** Where the sea meets the sky. */
export const HORIZON = 190;
/** Where feet go. */
export const GROUND = 300;

export type World = { width: number; tee: number; ball: number; pin: number };

export function worldOf(width: number): World {
  // Room for a brolly on one side and a flag blown straight out on the other
  const tee = Math.max(54, width * 0.14);
  return { width, tee, ball: tee + 15, pin: width - Math.max(46, width * 0.12) };
}

/** A share of the way from the ball to the flag, as a place in the drawing. */
export function across({ ball, pin }: World, along: number): number {
  return ball + (pin - ball) * along;
}

export function hazard(world: World, lie: Exclude<Lie, "hole">) {
  const from = across(world, HAZARDS[lie].from);
  const to = across(world, HAZARDS[lie].to);
  return { from, to, middle: (from + to) / 2, width: to - from };
}

/** A rolling bit of ground: everything under a line that goes up and down. */
export function hill(width: number, top: number, rise: number, waves: number, shift: number) {
  const steps = 48;
  const line = Array.from({ length: steps + 1 }, (_, i) => {
    const at = i / steps;
    const y =
      top -
      rise * Math.sin(at * waves * Math.PI + shift) -
      rise * 0.4 * Math.sin(at * waves * 2.3 * Math.PI + shift * 2);
    return `${(at * width).toFixed(1)} ${y.toFixed(1)}`;
  });
  return `M0 ${TALL} L${line.join(" L")} L${width} ${TALL} Z`;
}
