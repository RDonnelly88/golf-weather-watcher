"use client";

import { animate, useMotionValue, useReducedMotion, type MotionValue } from "motion/react";
import { useEffect, useState } from "react";

/** Waiting for a score, hitting it, watching it, and finding out. */
export type Phase = "address" | "swing" | "watch" | "stand";

/** Seconds from taking the club back to having it round the other shoulder. */
export const SWING = 1;
/** Seconds into that when it gets to the ball. */
export const IMPACT = 0.68;
/** Seconds from there until the ball stops. */
const FLIGHT = 1.7;

/**
 * Plays a shot each time it's given a new one to play.
 *
 * `flight` runs from nought to one as the ball goes from the tee to wherever it's going. Asked for less movement, the
 * ball's already there.
 */
export function useShot(shot: string | null): { phase: Phase; flight: MotionValue<number> } {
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
    setPhase("swing");
    const ball = animate(flight, 1, {
      delay: IMPACT,
      duration: FLIGHT,
      ease: "linear",
      onComplete: () => setPhase("stand"),
    });
    const held = animate(0, 1, { duration: SWING, onComplete: () => setPhase("watch") });
    return () => {
      ball.stop();
      held.stop();
    };
  }, [shot, still, flight]);

  return { phase, flight };
}
