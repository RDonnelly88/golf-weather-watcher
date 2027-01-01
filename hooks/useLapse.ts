"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

/** Long enough for the golfer to have hit one and had a look at it. */
const FIRST_MS = 3600;
const EACH_MS = 1900;

/**
 * The round, an hour at a time.
 *
 * Plays through once by itself and comes back to the tee. Anybody who's asked for less movement gets the first hour
 * and picks the rest themselves.
 */
export function useLapse(round: string | null, hours: number) {
  const still = useReducedMotion();
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setAt(0);
    setPlaying(round !== null && !still);
  }, [round, still]);

  useEffect(() => {
    if (!playing || hours < 2) return;
    const next = setTimeout(
      () => {
        const over = at + 1 >= hours;
        setAt(over ? 0 : at + 1);
        if (over) setPlaying(false);
      },
      at === 0 ? FIRST_MS : EACH_MS,
    );
    return () => clearTimeout(next);
  }, [playing, at, hours]);

  return {
    // A shorter round can arrive before the count's gone back to the start
    at: Math.min(at, Math.max(0, hours - 1)),
    playing,
    pause: () => setPlaying(false),
    play: () => {
      setAt(0);
      setPlaying(true);
    },
    show: (hour: number) => {
      setPlaying(false);
      setAt(hour);
    },
  };
}
