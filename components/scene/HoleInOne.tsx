import { motion, useReducedMotion } from "motion/react";

import { HORIZON, TALL, type World } from "@/components/scene/world";
import { EASE } from "@/lib/motion";

const COLOURS = ["var(--flag)", "var(--sun)", "var(--chalk)", "var(--sky-day-3)"];
const colour = (i: number) => COLOURS[i % COLOURS.length];

/** The same spread every time, so nothing jumps about when the page draws again. */
const scatter = (i: number, by: number) => (i * by) % 1;

const BITS = Array.from({ length: 56 }, (_, i) => ({
  x: scatter(i, 0.618),
  sway: (scatter(i, 0.37) - 0.5) * 60,
  delay: scatter(i, 0.755) * 1.6,
  lasts: 2.4 + scatter(i, 0.53) * 1.8,
  turns: 360 * (1 + (i % 3)) * (i % 2 ? 1 : -1),
}));

/** Each firework, over the sea: how far across, how high up and when. */
const ROCKETS = [
  { x: 0.24, y: 150, at: 0.1 },
  { x: 0.74, y: 120, at: 0.5 },
  { x: 0.46, y: 90, at: 0.95 },
  { x: 0.16, y: 70, at: 1.5 },
  { x: 0.84, y: 60, at: 1.9 },
  { x: 0.55, y: 140, at: 2.4 },
  { x: 0.32, y: 60, at: 2.9 },
] as const;
const SPARKS = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);

/** What's on the bunting, with a gap left between the words. */
const WORDS = [..."HOLE IN ONE"];
const WIDEST = 15;
/** How far the middle of it hangs below the ends. */
const SAG = 12;

function Gull() {
  return (
    <g fill="var(--chalk)" stroke="var(--shade)" strokeWidth="0.6">
      <path
        className="scene-flap"
        d="M0 -1 C-5 -13 -14 -15 -22 -11 C-15 -9 -9 -5 -4 1 Z M0 -1 C5 -13 14 -15 22 -11 C15 -9 9 -5 4 1 Z"
      />
      <ellipse rx="8" ry="3.6" />
      <circle cx="8" cy="-2" r="3" />
      <path d="M10.5 -2.5 L15 -1 L10.5 -0.4 Z" fill="var(--sun)" stroke="none" />
    </g>
  );
}

/** A couple of gulls, with something to say. */
function Bunting({ world }: { world: World }) {
  // Between the golfer and the flag, and under the score, which is bigger and so lower down on a bigger screen
  const wide = Math.min(WIDEST * WORDS.length, world.pin - world.tee - 26);
  const middle = (world.pin + world.tee) / 2;
  const down = Math.min(256, 142 + world.width * 0.285);
  const size = wide / WORDS.length / WIDEST;
  const hangs = (at: number) => SAG * (1 - (2 * at - 1) ** 2);

  return (
    <motion.g
      initial={{ x: -world.width, y: -30 }}
      animate={{ x: 0, y: 0 }}
      exit={{ x: world.width * 1.3, y: -60 }}
      transition={{ duration: 2, ease: EASE }}
    >
      <g transform={`translate(${middle} ${down})`}>
        <g className="scene-hover">
          <path
            d={`M${-wide / 2 - 4} -2 Q0 ${SAG * 2} ${wide / 2 + 4} -2`}
            fill="none"
            stroke="var(--chalk)"
            strokeWidth="1.4"
          />
          {WORDS.map((letter, i) => {
            const at = (i + 0.5) / WORDS.length;
            return letter === " " ? null : (
              <g key={i} transform={`translate(${(at - 0.5) * wide} ${hangs(at)}) scale(${size})`}>
                <path
                  d="M-7 -1 H7 L5.5 14 L0 19 L-5.5 14 Z"
                  fill={i % 2 ? "var(--sun)" : "var(--chalk)"}
                />
                <text
                  y="11"
                  textAnchor="middle"
                  className="text-[12px] font-black"
                  fill="var(--ink)"
                >
                  {letter}
                </text>
              </g>
            );
          })}
          {[-1, 1].map((end) => (
            <g key={end} transform={`translate(${end * (wide / 2 + 10)} -5)`}>
              <Gull />
            </g>
          ))}
        </g>
      </g>
    </motion.g>
  );
}

/** It's gone in. */
export default function HoleInOne({ world }: { world: World }) {
  const still = useReducedMotion();
  const { width } = world;

  return (
    <g>
      {!still &&
        ROCKETS.map((rocket) => (
          <g key={rocket.at} transform={`translate(${rocket.x * width} ${rocket.y})`}>
            <motion.path
              d={`M0 ${HORIZON - rocket.y} V0`}
              stroke="var(--sun)"
              strokeWidth="1.6"
              strokeLinecap="round"
              initial={{ pathLength: 0.2, pathOffset: 0, opacity: 0 }}
              animate={{ pathOffset: 0.8, opacity: [0, 1, 1, 0] }}
              transition={{ duration: 0.5, delay: rocket.at, ease: "easeOut" }}
            />
            {SPARKS.map((angle, i) => (
              <motion.circle
                key={angle}
                r="2.2"
                fill={colour(i)}
                initial={{ x: 0, y: 0, opacity: 0 }}
                animate={{
                  x: Math.cos(angle) * 44,
                  y: [0, Math.sin(angle) * 42, Math.sin(angle) * 44 + 16],
                  opacity: [0, 1, 0],
                }}
                transition={{ duration: 1.2, delay: rocket.at + 0.5, ease: "easeOut" }}
              />
            ))}
          </g>
        ))}

      <Bunting world={world} />

      {!still &&
        BITS.map((bit, i) => (
          <motion.rect
            key={bit.x}
            x={bit.x * width}
            width="5"
            height="8"
            rx="1"
            fill={colour(i)}
            initial={{ y: -20, x: 0, rotate: 0, opacity: 1 }}
            animate={{
              y: TALL,
              x: [0, bit.sway, -bit.sway * 0.5, bit.sway],
              rotate: bit.turns,
              opacity: [1, 1, 0],
            }}
            transition={{ duration: bit.lasts, delay: bit.delay, ease: "linear" }}
          />
        ))}
    </g>
  );
}
