import { AnimatePresence, motion } from "motion/react";

import { HORIZON, TALL, type World } from "@/components/scene/world";
import { CHANGE } from "@/lib/motion";
import type { Look } from "@/lib/scene";

/** How far down the rain goes before it's back where it started. */
const FALL = 120;

/** The same spread every time, so the server and the browser draw the same rain. */
const scatter = (i: number, by: number) => (i * by) % 1;

function Falling({
  width,
  thickness,
  snow,
  seconds,
}: {
  width: number;
  thickness: 1 | 2 | 3;
  snow: boolean;
  seconds: number;
}) {
  const count = Math.round((width / 26) * thickness);
  const drops = Array.from({ length: count }, (_, i) => ({
    x: (scatter(i, 0.618) * 1.5 - 0.25) * width,
    y: scatter(i, 0.755) * FALL,
  }));
  // Drawn once and stacked, so the whole lot is one thing moving rather than a hundred
  const d = Array.from({ length: TALL / FALL + 2 }, (_, row) =>
    drops
      .map(
        ({ x, y }) => `M${x.toFixed(1)} ${(y + (row - 1) * FALL).toFixed(1)} v${snow ? 0.1 : 12}`,
      )
      .join(""),
  ).join("");

  return (
    <path
      className="scene-fall"
      style={{ animationDuration: `${seconds}s` }}
      d={d}
      stroke="var(--rain)"
      strokeWidth={snow ? 4 : 1.5}
      strokeLinecap="round"
    />
  );
}

/** What's coming down, what's blowing about, and what you can't see through. */
export default function Weather({ look, world, id }: { look: Look; world: World; id: string }) {
  const { width } = world;
  const falling = look.snow ? 3 : look.rain;
  const slant = -look.blowing * Math.min(38, look.wind * 1.5);

  return (
    <g>
      <linearGradient id={`${id}-fog`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--cloud)" stopOpacity="0" />
        <stop offset="0.45" stopColor="var(--cloud)" stopOpacity="0.85" />
        <stop offset="1" stopColor="var(--cloud)" stopOpacity="0" />
      </linearGradient>
      <AnimatePresence initial={false}>
        {falling > 0 && (
          <motion.g
            key={`${look.snow}-${falling}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={CHANGE}
          >
            <g transform={`translate(${width / 2} 0) skewX(${slant}) translate(${-width / 2} 0)`}>
              <Falling
                width={width}
                thickness={falling as 1 | 2 | 3}
                snow={look.snow}
                seconds={look.snow ? 4 : 0.9 - falling * 0.14}
              />
            </g>
          </motion.g>
        )}
        {look.fog && (
          <motion.g
            key="fog"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={CHANGE}
          >
            <rect y={HORIZON - 70} width={width} height="200" fill={`url(#${id}-fog)`} />
          </motion.g>
        )}
        {look.storm && (
          <motion.path
            key="storm"
            className="scene-flash"
            d={`M${width * 0.84} 84 l-14 44 h13 l-9 42 l30 -56 h-14 l11 -30 Z`}
            fill="var(--sun)"
            exit={{ opacity: 0 }}
          />
        )}
      </AnimatePresence>

      {/* Blowing hard enough to see */}
      {look.wind >= 12 && (
        <g transform={look.blowing === 1 ? undefined : `translate(${width} 0) scale(-1 1)`}>
          {[
            [0.1, 150, 0],
            [0.45, 215, 0.9],
            [0.3, 250, 1.7],
          ].map(([x = 0, y = 0, delay = 0]) => (
            <path
              key={y}
              className="scene-gust"
              style={{ animationDelay: `${delay}s` }}
              d={`M${x * width} ${y} q28 -9 56 0 t56 0`}
              pathLength="1"
              fill="none"
              stroke="var(--chalk)"
              strokeOpacity="0.5"
              strokeWidth="2"
              strokeLinecap="round"
            />
          ))}
        </g>
      )}
    </g>
  );
}
