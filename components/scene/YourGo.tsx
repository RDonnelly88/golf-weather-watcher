"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRef } from "react";

import { GROUND, type World } from "@/components/scene/world";
import { SPRUNG } from "@/lib/motion";

/** How far to drag for all of it, in pixels. There's about that much room between the golfer and the edge of a phone. */
const ALL_THE_WAY = 105;
/** Less than this is somebody pressing it with a wobbly thumb. */
const BARELY = 0.06;
/** From the top of the golfer's hat. */
const TALL_AS = 100;

/**
 * The golfer, to get hold of.
 *
 * Pull back, and the club goes with you. Let go, and that's your shot. Back is to the left or down, as there isn't a lot
 * of left on a phone. Pressing it without pulling, which is all a keyboard can do, has the golfer take a swing at it.
 */
export default function YourGo({
  world,
  scale,
  had,
  onPull,
  onHit,
}: {
  world: World;
  /** Pixels to each unit of the drawing. */
  scale: number;
  /** They've had one, so they know how it works. */
  had: boolean;
  onPull: (pull: number | null) => void;
  onHit: (pull: number) => void;
}) {
  const from = useRef<{ x: number; y: number; pull: number } | null>(null);
  /** The press that ends a drag is a click too, and isn't another shot. */
  const dragged = useRef(false);

  return (
    <button
      type="button"
      // Upwards still scrolls the page, which is the way anybody's going from here
      className="focus-ring absolute flex -translate-x-1/2 cursor-grab touch-pan-down items-end justify-center rounded-3xl select-none active:cursor-grabbing"
      style={{
        left: (world.tee + 4) * scale,
        top: (GROUND - TALL_AS) * scale,
        width: 84 * scale,
        height: (TALL_AS + 26) * scale,
      }}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        from.current = { x: event.clientX, y: event.clientY, pull: 0 };
        dragged.current = false;
      }}
      onPointerMove={(event) => {
        const start = from.current;
        if (!start) return;
        const back = Math.max(0, start.x - event.clientX);
        const down = Math.max(0, event.clientY - start.y);
        start.pull = Math.min(1, Math.hypot(back, down) / ALL_THE_WAY);
        if (start.pull < BARELY && !dragged.current) return;
        dragged.current = true;
        onPull(start.pull);
      }}
      onPointerUp={() => {
        const pull = from.current?.pull ?? 0;
        from.current = null;
        if (!dragged.current) return;
        onPull(null);
        // All the way back to where it started is changing your mind
        if (pull >= BARELY) onHit(pull);
      }}
      onPointerCancel={() => {
        from.current = null;
        onPull(null);
      }}
      onClick={() => {
        if (!dragged.current) onHit(0.58 + Math.random() * 0.26);
        dragged.current = false;
      }}
    >
      <span className="sr-only">Hit one yourself</span>
      <AnimatePresence>
        {!had && (
          <motion.span
            aria-hidden
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ ...SPRUNG, delay: 0.4 }}
            className="rounded-full glass px-2.5 py-1 text-[11px] leading-none font-bold whitespace-nowrap"
          >
            ↙ Pull back
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
