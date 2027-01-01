import { motion } from "motion/react";

import { HORIZON, TALL, type World } from "@/components/scene/world";
import { litMoon } from "@/lib/moon";
import { CHANGE } from "@/lib/motion";
import type { Look } from "@/lib/scene";
import { sunHeight } from "@/lib/sun";

/** Where the stars are, as shares of the width and of the sky. */
const STARS = [
  [0.06, 0.2, 1.2],
  [0.13, 0.5, 0.8],
  [0.21, 0.12, 1],
  [0.3, 0.36, 0.8],
  [0.37, 0.08, 1.3],
  [0.48, 0.24, 0.8],
  [0.56, 0.1, 1],
  [0.63, 0.44, 0.9],
  [0.7, 0.16, 1.3],
  [0.78, 0.34, 0.8],
  [0.9, 0.12, 1.1],
  [0.95, 0.42, 0.9],
] as const;

/** Each cloud: how far across, how far down, how big, and how overcast it has to be before it's there. */
const CLOUDS = [
  { x: 0.1, y: 0.56, size: 0.7, from: 0.08 },
  { x: 0.66, y: 0.66, size: 0.8, from: 0.22 },
  { x: 0.3, y: 0.78, size: 0.6, from: 0.4 },
  { x: 0.95, y: 0.55, size: 0.9, from: 0.55 },
  { x: 0.28, y: 0.12, size: 1.2, from: 0.68 },
  { x: 0.6, y: 0.4, size: 1.15, from: 0.8 },
] as const;

/** As high as the sun's drawn, in degrees. Any further up and it'd be behind the writing. */
const TOP_OF_THE_SKY = 60;

const MOON = 15;

const CLOUD =
  "M-34 12 C-48 12 -48 -4 -34 -5 C-34 -20 -12 -24 -6 -13 C2 -24 22 -20 22 -6 C38 -8 42 12 28 12 Z";

/** The sky at that hour: its colour, the sun or the moon, and as much cloud as was forecast. */
export default function Sky({
  look,
  world,
  top,
  latitude,
  id,
}: {
  look: Look;
  world: World;
  /** The highest part of the drawing that shows, so the sun isn't off the top of a short one. */
  top: number;
  /** Which says how high the sun gets, and which way up the moon is. */
  latitude: number;
  id: string;
}) {
  const { width } = world;
  const room = HORIZON - top;
  const sun = look.sun ?? 0.5;
  const height = Math.min(1, Math.max(0, sunHeight(sun, look.overhead, latitude) / TOP_OF_THE_SKY));
  const murk = look.fog ? 0.6 : Math.max(0, (look.cloud - 0.35) / 0.65);

  return (
    <g>
      <defs>
        {(["day", "gold", "grey", "night"] as const).map((time) => (
          <linearGradient key={time} id={`${id}-${time}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={`var(--sky-${time}-1)`} />
            <stop offset="0.6" stopColor={`var(--sky-${time}-2)`} />
            <stop offset="1" stopColor={`var(--sky-${time}-3)`} />
          </linearGradient>
        ))}
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor="var(--sun)" stopOpacity="0.75" />
          <stop offset="1" stopColor="var(--sun)" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Four skies on top of each other, each as strong as the hour calls for */}
      <rect y={top} width={width} height={room + 40} fill={`url(#${id}-day)`} />
      {(
        [
          ["gold", look.golden * (1 - murk * 0.6)],
          ["night", look.night],
          ["grey", murk * (1 - look.night * 0.75)],
        ] as const
      ).map(([time, strength]) => (
        <motion.rect
          key={time}
          y={top}
          width={width}
          height={room + 40}
          fill={`url(#${id}-${time})`}
          initial={false}
          animate={{ opacity: strength }}
          transition={CHANGE}
        />
      ))}

      <motion.g
        initial={false}
        animate={{ opacity: look.night * (1 - look.cloud * 0.9) }}
        transition={CHANGE}
      >
        {STARS.map(([x, y, size]) => (
          <circle key={x} cx={x * width} cy={top + y * room} r={size} fill="var(--chalk)" />
        ))}
        {/* Tipped over a bit, as it usually is, and the other way round from the south */}
        <g
          transform={`translate(${width * 0.88} ${top + room * 0.62}) scale(${latitude < 0 ? -1 : 1} 1) rotate(20)`}
          fill="var(--moon)"
        >
          <circle r={MOON} opacity="0.14" />
          <path d={litMoon(look.moon, MOON)} />
        </g>
      </motion.g>

      <motion.g
        initial={false}
        animate={{
          // Off to the right, where there's no writing for it to be behind
          x: width * (0.72 + 0.2 * sun),
          y: HORIZON - 4 - height * room * 0.42,
          opacity: look.sun === null ? 0 : 1 - murk * 0.85,
        }}
        transition={CHANGE}
      >
        <circle r="62" fill={`url(#${id}-glow)`} />
        <circle r="19" fill="var(--sun)" />
      </motion.g>

      {CLOUDS.map((cloud) => (
        <motion.g
          key={cloud.x}
          initial={false}
          animate={{ opacity: look.cloud >= cloud.from ? 0.85 : 0 }}
          transition={CHANGE}
        >
          <g
            transform={`translate(${cloud.x * width} ${top + cloud.y * room}) scale(${cloud.size})`}
          >
            <g
              className="scene-drift"
              style={{ animationDuration: `${Math.round(60 / (4 + look.wind))}s` }}
            >
              <path d={CLOUD} fill="var(--cloud)" />
              <motion.path
                d={CLOUD}
                fill="var(--cloud-dark)"
                initial={false}
                animate={{ opacity: Math.max(murk, look.night) }}
                transition={CHANGE}
              />
            </g>
          </g>
        </motion.g>
      ))}
      <rect y={HORIZON} width={width} height={TALL - HORIZON} fill="var(--sea)" />
    </g>
  );
}
