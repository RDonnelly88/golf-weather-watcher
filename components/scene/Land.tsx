import { motion } from "motion/react";

import { GROUND, HORIZON, TALL, hazard, hill, type World } from "@/components/scene/world";
import { CHANGE } from "@/lib/motion";
import { flagDroop, type Look } from "@/lib/scene";

/** The turbines out at sea, as shares of the width, with the further ones smaller. */
const TURBINES = [
  { x: 0.3, size: 0.62 },
  { x: 0.38, size: 0.8 },
  { x: 0.55, size: 0.7 },
  { x: 0.64, size: 0.95 },
] as const;

/** Below this there isn't enough wind to turn one. */
const CUT_IN_MPH = 6;

function Turbine({ x, size, wind }: { x: number; size: number; wind: number }) {
  return (
    <g transform={`translate(${x} ${HORIZON + 2}) scale(${size})`} stroke="var(--turbine)">
      <path d="M0 0 V-46" strokeWidth="2.2" strokeLinecap="round" />
      <g transform="translate(0 -46)">
        <g
          className={wind >= CUT_IN_MPH ? "scene-turn" : undefined}
          style={{ animationDuration: `${(60 / Math.max(CUT_IN_MPH, wind)).toFixed(1)}s` }}
        >
          <path
            d="M0 0 V-22 M0 0 L19 11 M0 0 L-19 11"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
          {/* Keeps the blades' box centred on the hub, which is what they turn about */}
          <circle r="22" fill="none" stroke="none" />
        </g>
      </g>
    </g>
  );
}

const BLADES = "M-7 0 Q-8 -9 -11 -13 M-3 0 Q-3 -12 -4 -18 M1 0 Q2 -11 4 -16 M5 0 Q7 -8 11 -11";

function Grass({ look, x, y }: { look: Look; x: number; y: number }) {
  const { blowing, wind, frost } = look;
  return (
    <g
      transform={`translate(${x} ${y}) scale(${blowing} 1) skewX(${-Math.min(32, wind * 1.3)})`}
      strokeWidth="1.8"
      strokeLinecap="round"
      fill="none"
    >
      <path d={BLADES} stroke="var(--marram)" />
      <motion.path
        d={BLADES}
        stroke="var(--frost)"
        initial={false}
        animate={{ opacity: frost }}
        transition={CHANGE}
      />
    </g>
  );
}

/** Where the frost catches the light: shares of the width, and how far down. */
const GLINTS = [
  [0.03, 284],
  [0.11, 322],
  [0.24, 262],
  [0.29, 308],
  [0.38, 276],
  [0.44, 325],
  [0.52, 256],
  [0.58, 284],
  [0.64, 318],
  [0.69, 264],
  [0.79, 282],
  [0.9, 272],
  [0.96, 312],
] as const;

/** A frost on the ground, thickest in the distance and thinner towards us. */
function Frost({ id, frost, width }: { id: string; frost: number; width: number }) {
  return (
    <motion.g initial={false} animate={{ opacity: frost }} transition={CHANGE}>
      <linearGradient id={`${id}-frost`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--frost)" stopOpacity="0.9" />
        <stop offset="0.5" stopColor="var(--frost)" stopOpacity="0.72" />
        <stop offset="1" stopColor="var(--frost)" stopOpacity="0.3" />
      </linearGradient>
      <rect y="235" width={width} height={TALL - 235} fill={`url(#${id}-frost)`} />
    </motion.g>
  );
}

function Glints({ frost, width }: { frost: number; width: number }) {
  return (
    <motion.g
      initial={false}
      animate={{ opacity: frost }}
      transition={CHANGE}
      fill="var(--chalk)"
      stroke="var(--ice)"
      strokeWidth="0.4"
    >
      {GLINTS.map(([x, y], i) => (
        <g key={x} transform={`translate(${x * width} ${y})`}>
          <path
            className="scene-twinkle"
            style={{ animationDelay: `${-(i * 0.73) % 3}s` }}
            d="M0 -5.5 L1.1 -1.1 L5.5 0 L1.1 1.1 L0 5.5 L-1.1 1.1 L-5.5 0 L-1.1 -1.1 Z"
          />
        </g>
      ))}
    </motion.g>
  );
}

/** The flag, flying whichever way and however hard the wind's blowing. */
function Flag({ look, x }: { look: Look; x: number }) {
  const droop = flagDroop(look.wind);

  return (
    <g transform={`translate(${x} ${GROUND})`}>
      <ellipse rx="5" ry="1.6" fill="var(--hole)" />
      <path d="M0 0 V-96" stroke="var(--chalk)" strokeWidth="2.4" strokeLinecap="round" />
      <g transform={`translate(0 -95) scale(${look.blowing} 1)`}>
        <motion.g
          style={{ transformBox: "view-box", originX: 0, originY: 0 }}
          initial={false}
          // Sheared rather than turned, so the edge that's tied on stays against the pole
          animate={{ skewY: droop, scaleX: Math.cos((droop * Math.PI) / 180) }}
          transition={CHANGE}
        >
          <path
            className="scene-flutter"
            style={{ animationDuration: `${(6 / (4 + look.wind)).toFixed(2)}s` }}
            d="M0 0 C12 -3 22 5 38 8 C24 13 12 20 0 22 Z"
            fill="var(--flag)"
          />
        </motion.g>
      </g>
    </g>
  );
}

/** Where water lies when there's too much of it: shares of the width, how far down, how wide, and how wet it has to be. */
const PUDDLES = [
  { x: 0.05, y: 313, wide: 20, from: 1 },
  { x: 0.6, y: 311, wide: 24, from: 1 },
  { x: 0.28, y: 276, wide: 16, from: 2 },
  { x: 0.72, y: 326, wide: 28, from: 2 },
  { x: 0.5, y: 290, wide: 13, from: 2 },
] as const;

/** How white the ground is before the water on it turns to ice. */
const FROZEN = 0.6;

/** The coast, the hole, and everything on it that stays where it is. */
export default function Land({ look, world, id }: { look: Look; world: World; id: string }) {
  const { width, pin } = world;
  const burn = hazard(world, "burn");
  const bunker = hazard(world, "bunker");
  // Smaller on a phone, where there's less between one thing and the next
  const roomy = Math.min(1, width / 340);
  const turf = hill(width, 252, 7, 2.2, 1.9);
  /** The stripes run away to a point on the horizon, like the mower went up and back. */
  const stripes = Array.from({ length: 9 }, (_, i) => {
    const at = (i - 4) * width * 0.16;
    const wide = width * 0.08;
    const far = width * 0.56;
    return `M${far + at * 0.3} 236 L${far + (at + wide) * 0.3} 236 L${far + (at + wide) * 1.5} ${TALL} L${far + at * 1.5} ${TALL} Z`;
  }).join(" ");

  return (
    <g>
      <defs>
        <clipPath id={`${id}-turf`}>
          <path d={turf} />
        </clipPath>
      </defs>

      {[0.1, 0.34, 0.52, 0.72, 0.88].map((x, i) => (
        <path
          key={x}
          d={`M${x * width} ${HORIZON + 7 + (i % 3) * 5} h${22 + (i % 2) * 14}`}
          stroke="var(--glint)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      ))}
      {TURBINES.map((turbine) => (
        <Turbine key={turbine.x} x={turbine.x * width} size={turbine.size} wind={look.wind} />
      ))}

      <path d={hill(width, 212, 12, 1.5, 3.6)} fill="var(--dune-far)" />
      <path d={hill(width, 232, 11, 2.4, 0.4)} fill="var(--dune-near)" />
      <motion.g
        fill="var(--frost)"
        initial={false}
        animate={{ opacity: look.frost }}
        transition={CHANGE}
      >
        <path d={hill(width, 212, 12, 1.5, 3.6)} opacity="0.75" />
        <path d={hill(width, 232, 11, 2.4, 0.4)} opacity="0.55" />
      </motion.g>
      <path d={turf} fill="var(--turf)" />
      <g clipPath={`url(#${id}-turf)`}>
        <path d={stripes} fill="var(--turf-stripe)" />
        <Frost id={id} frost={look.frost} width={width} />
        {/* The burn, winding down across the hole and out of the front of the picture */}
        <path
          d={`M${burn.middle + burn.width * 0.9} 240 C${burn.middle + burn.width * 0.2} 262 ${burn.middle + burn.width * 0.5} 280 ${burn.from + burn.width * 0.1} 294 C${burn.from - burn.width * 0.5} 318 ${burn.middle} 350 ${burn.from - burn.width} ${TALL} L${burn.to - burn.width * 0.2} ${TALL} C${burn.to + burn.width * 0.5} 350 ${burn.to - burn.width * 0.2} 320 ${burn.to} 300 C${burn.to + burn.width * 0.5} 282 ${burn.middle + burn.width * 0.6} 262 ${burn.middle + burn.width * 1.1} 240 Z`}
          fill="var(--burn)"
        />
        {/* Ice, a plate at a time, and it takes a proper frost */}
        <motion.g
          initial={false}
          animate={{ opacity: look.frost >= FROZEN ? 1 : 0 }}
          transition={CHANGE}
          fill="var(--ice)"
        >
          {[
            [0.62, 252, 0.3],
            [0.3, 268, 0.42],
            [0.02, 286, 0.36],
            [-0.2, 304, 0.5],
            [-0.5, 326, 0.56],
          ].map(([x = 0, y = 0, size = 0]) => (
            <path
              key={y}
              transform={`translate(${burn.middle + x * burn.width * 0.8} ${y}) scale(${Math.min(1.5, burn.width / 34) * size * 1.5} ${size * 1.5})`}
              d="M-16 1 L-9 -6 L4 -7 L15 -3 L13 5 L0 8 L-12 6 Z"
            />
          ))}
        </motion.g>
      </g>

      {PUDDLES.map(({ wide, ...puddle }) => (
        <motion.g
          key={puddle.x}
          initial={false}
          animate={{ opacity: look.puddles >= puddle.from ? 1 : 0 }}
          transition={CHANGE}
        >
          <ellipse
            cx={puddle.x * width}
            cy={puddle.y}
            rx={wide * roomy}
            ry={wide * roomy * 0.2}
            fill="var(--burn)"
          />
          <motion.ellipse
            cx={puddle.x * width}
            cy={puddle.y}
            rx={wide * roomy}
            ry={wide * roomy * 0.2}
            fill="var(--ice)"
            initial={false}
            animate={{ opacity: look.frost >= FROZEN ? 1 : 0 }}
            transition={CHANGE}
          />
          <path
            d={`M${puddle.x * width - wide * roomy * 0.5} ${puddle.y - 1} h${wide * roomy * 0.5}`}
            stroke="var(--glint)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </motion.g>
      ))}

      <ellipse
        cx={bunker.middle}
        cy={GROUND + 1}
        rx={bunker.width * 0.66}
        ry="11"
        fill="var(--turf-edge)"
      />
      <ellipse
        cx={bunker.middle}
        cy={GROUND + 3}
        rx={bunker.width * 0.6}
        ry="8.5"
        fill="var(--sand)"
      />
      <motion.ellipse
        cx={bunker.middle}
        cy={GROUND + 3}
        rx={bunker.width * 0.6}
        ry="8.5"
        fill="var(--frost)"
        initial={false}
        animate={{ opacity: look.frost * 0.45 }}
        transition={CHANGE}
      />

      <ellipse
        cx={pin - hazard(world, "green").width * 0.35}
        cy={GROUND + 2}
        rx={hazard(world, "green").width * 1.05}
        ry="13"
        fill="var(--green)"
      />
      <motion.ellipse
        cx={pin - hazard(world, "green").width * 0.35}
        cy={GROUND + 2}
        rx={hazard(world, "green").width * 1.05}
        ry="13"
        fill="var(--frost)"
        initial={false}
        animate={{ opacity: look.frost * 0.55 }}
        transition={CHANGE}
      />
      <Glints frost={look.frost} width={width} />

      {[
        [0.02, 268],
        [0.93, 262],
        [0.985, 284],
        [0.45, 262],
        [0.5, 266],
      ].map(([x = 0, y = 0]) => (
        <Grass key={x} look={look} x={x * width} y={y} />
      ))}
      <Flag look={look} x={pin} />
    </g>
  );
}
