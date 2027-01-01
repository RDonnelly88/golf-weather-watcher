import type { Transition } from "motion/react";

/*
 * How things move, so they all move alike. What comes, goes or changes is Motion's. What never stops, like a
 * spinner, is CSS in globals.css, which a phone can keep up without any help from the page.
 */

/** Takes its time getting there, like a gauge. */
export const SWEEP = { type: "spring", stiffness: 75, damping: 18 } satisfies Transition;
/** Quick away and slow to finish, for a count or a bar. */
export const EASE = [0.22, 1, 0.36, 1] as const;
/** The weather turning, or the sun getting round to the next hour. */
export const CHANGE = { duration: 1.1, ease: "easeInOut" } satisfies Transition;
/** Somebody moving: quick, with a bit of a wobble at the end. */
export const SPRUNG = { type: "spring", stiffness: 260, damping: 16 } satisfies Transition;
/** A golf swing: slow back, a beat at the top, and then not slow. */
export const WHACK = {
  ease: ["easeOut", "linear", "easeIn", "easeOut"],
} satisfies Transition;
/** The same from the top, when it's been pulled back already. */
export const LET_GO = { ease: ["easeIn", "easeOut"] } satisfies Transition;
