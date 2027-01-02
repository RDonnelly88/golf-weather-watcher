"use client";

import {
  Cloud,
  CloudFog,
  CloudRain,
  Droplets,
  Flame,
  Leaf,
  Moon,
  Snowflake,
  Sun,
  Tornado,
  type LucideIcon,
} from "lucide-react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { useEffect, useId, useState } from "react";

import Collie from "@/components/scene/Collie";
import { useSize } from "@/hooks/useSize";
import { SPRUNG, SWEEP } from "@/lib/motion";
import { kitFor, MIST } from "@/lib/scene";
import { WEIGHTS, along, type RoundScore, type Slope } from "@/lib/scoring";

/** In pixels: where a hundred is, where nought is, and the bottom of the turf under it. */
const TOP = 96;
const FOOT = 186;
const TALL = 222;
/** Kept clear at each side, so there's room for a dog at either end. */
const SIDE = 26;
/** As near together as two posts can go and still be read. */
const APART = 46;
/** Slower than this, in pixels a second, and it's standing. */
const WALKING = 12;
/** In ms: how long the dog gives the ground to come up before running on. */
const COMES_ON = 450;

/** What's at either end, and what the sky's like there. */
const ENDS: Record<
  Exclude<Slope["key"], "thunder">,
  { sky: [string, string]; low: LucideIcon; high: LucideIcon }
> = {
  rain: { sky: ["--sky-day-2", "--sky-grey-1"], low: Sun, high: CloudRain },
  temperature: { sky: ["--sky-grey-2", "--sky-gold-2"], low: Snowflake, high: Flame },
  wind: { sky: ["--sky-day-2", "--sky-grey-2"], low: Leaf, high: Tornado },
  cloud: { sky: ["--sky-day-2", "--sky-grey-2"], low: Sun, high: Cloud },
  daylight: { sky: ["--sky-night-2", "--sky-day-2"], low: Moon, high: Sun },
  fog: { sky: ["--sky-grey-2", "--sky-day-2"], low: CloudFog, high: Sun },
  frost: { sky: ["--sky-grey-2", "--sky-day-2"], low: Snowflake, high: Leaf },
  ground: { sky: ["--sky-day-2", "--sky-grey-1"], low: Sun, high: Droplets },
};

/** A tenth's as fine as any of it's forecast. */
const plain = (value: number) => String(Number(value.toFixed(1)));

/**
 * What a factor scores at every reading, as a hill: the higher the ground the better, with a flag in the round's.
 *
 * Run a finger along it and the dog goes too, which is how you find out what you're hoping for.
 */
export default function FactorHill({
  factor,
  drag,
  id,
}: {
  factor: Slope<keyof typeof ENDS>;
  /** What it takes off the rest, when that's what's being shown rather than what it scored. */
  drag?: NonNullable<RoundScore["drag"]>;
  id: string;
}) {
  const still = useReducedMotion();
  const paint = useId();
  const { ref, size } = useSize<HTMLDivElement>();
  /** Where the finger is, as a reading. Null when there isn't one. */
  const [tried, setTried] = useState<number | null>(null);

  const { curve, unit, key } = factor;
  const share = key in WEIGHTS ? Math.round(WEIGHTS[key as keyof typeof WEIGHTS] * 100) : null;
  const low = curve.at(0)?.[0] ?? 0;
  const high = curve.at(-1)?.[0] ?? 1;

  const width = size?.width ?? 0;
  const run = Math.max(1, width - SIDE * 2);
  const readingAt = (x: number) => low + Math.min(1, Math.max(0, (x - SIDE) / run)) * (high - low);
  const placeOf = (at: number) =>
    SIDE + ((Math.min(high, Math.max(low, at)) - low) / (high - low)) * run;
  const heightOf = (score: number) => FOOT - ((FOOT - TOP) * score) / 100;
  const groundAt = (x: number) => heightOf(along(curve, readingAt(x)));

  const ridge = [
    `0 ${heightOf(curve.at(0)?.[1] ?? 0)}`,
    ...curve.map(([at, score]) => `${placeOf(at)} ${heightOf(score)}`),
    `${width} ${heightOf(curve.at(-1)?.[1] ?? 0)}`,
  ].join(" L");

  // Posts where the curve turns, leaving out any that'd be on top of the last
  const posts = curve.reduce<number[]>((kept, [at]) => {
    const last = kept.at(-1);
    return last === undefined || placeOf(at) - placeOf(last) >= APART ? [...kept, at] : kept;
  }, []);

  const flag = factor.at === null ? null : placeOf(factor.at);
  // Clear of the flag, on whichever side has the room
  const beside = flag === null ? width / 2 : flag + (flag > width / 2 ? -62 : 62);
  const goal = tried === null ? beside : placeOf(tried);
  const [on, setOn] = useState(false);

  const wet = key === "rain" && (tried ?? factor.at ?? 0) > 0;
  const cold =
    key === "temperature" &&
    kitFor({ ...MIST, feelsLike: tried ?? factor.at ?? MIST.feelsLike }).scarf;

  const x = useSpring(-SIDE * 2, { stiffness: 130, damping: 21 });
  const y = useTransform(x, groundAt);
  const tilt = useTransform(x, (at) => {
    const slope = (groundAt(at + 9) - groundAt(at - 9)) / 18;
    return (Math.atan(slope) * 180) / Math.PI;
  });
  const [going, setGoing] = useState({ running: false, facing: 1 });

  useEffect(() => {
    const waiting = setTimeout(() => setOn(true), COMES_ON);
    return () => clearTimeout(waiting);
  }, []);
  useEffect(() => {
    if (still) x.jump(goal);
    else if (on) x.set(goal);
  }, [goal, on, still, x]);
  useMotionValueEvent(x, "change", () => {
    const speed = x.getVelocity();
    const running = Math.abs(speed) > WALKING && !still;
    const facing = running ? Math.sign(speed) : going.facing;
    if (running !== going.running || facing !== going.facing) setGoing({ running, facing });
  });

  const { sky, low: Low, high: High } = ENDS[key];

  return (
    <div id={id} className="overflow-hidden rounded-2xl bg-surface">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 p-4 md:px-5">
        <h3 className="section-title">
          {factor.label}
          {drag && " penalty"} <span className="tabular font-normal">{factor.reading}</span>
        </h3>
        <p className="text-sm text-muted-foreground">
          {drag
            ? "Comes off the total"
            : share === null
              ? "Multiplies the rest"
              : `${share}% of the score`}
        </p>
      </div>

      <div
        ref={ref}
        aria-hidden
        className="relative cursor-pointer touch-pan-y overflow-hidden text-(--chalk) select-none"
        style={{
          height: TALL,
          background: `linear-gradient(to right, var(${sky[0]}), var(${sky[1]}))`,
        }}
        onPointerDown={(event) =>
          setTried(readingAt(event.clientX - event.currentTarget.getBoundingClientRect().left))
        }
        onPointerMove={(event) =>
          setTried(readingAt(event.clientX - event.currentTarget.getBoundingClientRect().left))
        }
        onPointerLeave={() => setTried(null)}
        onPointerCancel={() => setTried(null)}
      >
        <Low className="absolute top-3 left-3 size-6" />
        <High className="absolute top-3 right-3 size-6" />

        {size && (
          <svg width={width} height={TALL} className="absolute inset-0 block">
            <clipPath id={paint}>
              <path d={`M0 ${TALL} L${ridge} V${TALL} Z`} />
            </clipPath>
            {/* The ground comes up, and then there's somewhere to put a flag */}
            <motion.g
              style={{ transformBox: "view-box", originX: 0, originY: 1 }}
              initial={still ? false : { scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={SWEEP}
            >
              <g clipPath={`url(#${paint})`}>
                <rect width={width} height={TALL} fill="var(--turf)" />
                {Array.from({ length: Math.ceil(width / 56) }, (_, i) => (
                  <path
                    key={i}
                    d={`M${i * 56} ${TALL} l18 -${TALL} h28 l-18 ${TALL} Z`}
                    fill="var(--turf-stripe)"
                  />
                ))}
                <path
                  d={`M${ridge}`}
                  fill="none"
                  stroke="var(--green)"
                  strokeWidth="9"
                  strokeLinejoin="round"
                />
                <rect y={TALL - 26} width={width} height="26" fill="var(--turf-edge)" />
              </g>
              {posts.map((at) => (
                <text
                  key={at}
                  // The first has the unit on it, so it's kept off the edge
                  x={at === low ? 12 : placeOf(at)}
                  y={TALL - 9}
                  textAnchor={at === low ? "start" : "middle"}
                  fill="var(--chalk)"
                  className="tabular text-xs font-semibold"
                >
                  {at}
                  {at === low && unit}
                </text>
              ))}
            </motion.g>

            {drag && (
              <g>
                <path
                  d={`M0 ${heightOf(drag.under)} H${width}`}
                  stroke="var(--chalk)"
                  strokeWidth="2"
                  strokeDasharray="2 7"
                  strokeLinecap="round"
                />
                <text
                  x={width - 12}
                  y={heightOf(drag.under) - 8}
                  textAnchor="end"
                  fill="var(--chalk)"
                  className="tabular text-xs font-semibold"
                >
                  {drag.under}
                </text>
              </g>
            )}

            <motion.g style={{ x, y }}>
              <motion.g style={{ rotate: tilt, transformBox: "view-box", originX: 0, originY: 0 }}>
                <g transform={`scale(${going.facing} 1)`}>
                  <Collie running={going.running} wet={wet && !going.running} coat={cold} />
                </g>
              </motion.g>
            </motion.g>

            {flag !== null && (
              <motion.g
                initial={still ? false : { x: flag, y: -TALL }}
                animate={{ x: flag, y: groundAt(flag) }}
                transition={{ ...SPRUNG, delay: still ? 0 : 0.35 }}
              >
                <ellipse rx="6" ry="2" fill="var(--hole)" />
                <path d="M0 0 V-50" stroke="var(--chalk)" strokeWidth="3" strokeLinecap="round" />
                <path
                  d={
                    flag > width / 2
                      ? "M-1 -51 H-38 L-33 -39 L-38 -27 H-1 Z"
                      : "M1 -51 H38 L33 -39 L38 -27 H1 Z"
                  }
                  fill="var(--flag)"
                />
                <text
                  x={flag > width / 2 ? -17 : 17}
                  y="-33.5"
                  textAnchor="middle"
                  fill="var(--ink)"
                  className="tabular text-sm font-extrabold"
                >
                  {factor.score}
                </text>
              </motion.g>
            )}
          </svg>
        )}

        {tried !== null && (
          <motion.p
            className="tabular pointer-events-none absolute top-3 rounded-full bg-(--chalk) px-3 py-1 text-sm font-bold whitespace-nowrap text-(--ink)"
            // Over the dog, but never off the edge
            style={{ left: Math.min(width - 84, Math.max(84, placeOf(tried))), x: "-50%" }}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={SPRUNG}
          >
            {plain(tried)}
            {unit}: {Math.round(along(curve, tried))}
          </motion.p>
        )}
      </div>

      <p className="p-4 text-sm text-muted-foreground md:px-5">
        {drag ? (
          <span className="tabular block">
            Anything that scores under {drag.under} spoils the rest of the round as well, so what
            it's short by comes off again: {drag.under} − {factor.score} = {drag.points}
          </span>
        ) : (
          factor.note && <span className="block">{factor.note}</span>
        )}
        Take the dog along the hill to try the rest
      </p>

      <table className="sr-only">
        <caption>What {factor.label.toLowerCase()} scores</caption>
        <tbody>
          {curve.map(([at, score]) => (
            <tr key={at}>
              <th scope="row">
                {at}
                {unit}
              </th>
              <td>{score}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
