"use client";

import { animate, useMotionValue, useReducedMotion, type MotionValue } from "motion/react";
import { useEffect, useState } from "react";

/** Waiting, hitting it, watching it, and finding out. A `down` is a swing that starts with the club already back. */
export type Phase = "address" | "swing" | "down" | "watch" | "stand";

/** Seconds from the start of a swing to having the club round the other shoulder, and to when it gets to the ball. */
export const SWINGS = {
  swing: { lasts: 1, impact: 0.68 },
  down: { lasts: 0.5, impact: 0.16 },
} as const;
/** Seconds from there until the ball stops. */
const FLIGHT = 1.7;

/**
 * Plays a shot each time it's given a new one to play.
 *
 * `flight` runs from nought to one as the ball goes from the tee to wherever it's going. Asked for less movement, the
 * ball's already there.
 */
export function useShot(
  shot: string | null,
  swing: keyof typeof SWINGS,
): {
  phase: Phase;
  flight: MotionValue<number>;
} {
  const still = useReducedMotion();
  const flight = useMotionValue(0);
  const [phase, setPhase] = useState<Phase>("address");

  useEffect(() => {
    if (shot === null || still) {
      flight.set(shot === null ? 0 : 1);
      setPhase(shot === null ? "address" : "stand");
      return;
    }

    flight.set(0);
    setPhase(swing);
    const { lasts, impact } = SWINGS[swing];
    const ball = animate(flight, 1, {
      delay: impact,
      duration: FLIGHT,
      ease: "linear",
      onComplete: () => setPhase("stand"),
    });
    const held = animate(0, 1, { duration: lasts, onComplete: () => setPhase("watch") });
    return () => {
      ball.stop();
      held.stop();
    };
  }, [shot, swing, still, flight]);

  return { phase, flight };
}
