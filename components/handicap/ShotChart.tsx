"use client";

import { motion } from "motion/react";
import { useState } from "react";

import Counter from "@/components/Counter";
import { useSize } from "@/hooks/useSize";
import { formatHandicap, formatToPar, type BandRow } from "@/lib/handicap";
import { EASE, SPRUNG } from "@/lib/motion";

/** In pixels: where the grass is, the furthest anything goes up or down from it, and the strip for the scores. */
const GROUND = 196;
const REACH = 68;
const STRIP = 28;
const TALL = GROUND + REACH + 12 + STRIP;
/** Between one score and the next. */
const GAP = 4;
/** Narrower than this and only every other score's written down. */
const ROOM = 25;
const BALL = 6;

/** What a score's worth, in words. */
function worth(row: BandRow, index: number): string {
  if (row.expected) return "Playing to your handicap";
  const yours = formatHandicap(index);
  const counts = `Counts as ${formatHandicap(row.differential)}`;
  if (row.against === 0) return `${counts}, level with you`;
  const by = Math.abs(row.against).toFixed(1);
  return `${counts}, ${by} ${row.against < 0 ? "better" : "worse"} than your ${yours}`;
}

/**
 * What every score round here would be worth.
 *
 * Level ground's your handicap. A better score stands up out of it, as high as it's better, and a worse one's in the
 * sand. The flag's in the one that's playing to your handicap, and the ball goes wherever you want to ask about.
 */
export default function ShotChart({ rows, index }: { rows: BandRow[]; index: number }) {
  const { ref, size } = useSize<HTMLDivElement>();
  const par = rows.findIndex((row) => row.expected);
  /** How many shots from there the ball is, so it's still asking the same thing when the tees change. */
  const [off, setOff] = useState(0);

  const at = Math.min(rows.length - 1, Math.max(0, par + off));
  const picked = rows.at(at);
  if (!picked) return null;

  const width = size?.width ?? 0;
  const slot = width / rows.length;
  const middle = (i: number) => slot * (i + 0.5);
  const furthest = Math.max(1, ...rows.map((row) => Math.abs(row.against)));
  /** Below the ground's more, the way the screen counts. */
  const levelOf = (row: BandRow) => GROUND + (REACH * row.against) / furthest;
  const rest = levelOf(picked) - BALL;
  const words = worth(picked, index);

  return (
    <div>
      <div
        ref={ref}
        className="relative overflow-hidden rounded-2xl bg-linear-to-b from-(--sky-day-1) to-(--sky-day-2) text-(--chalk)"
        style={{ height: TALL }}
      >
        {size && (
          <svg width={width} height={TALL} className="absolute inset-0 block" aria-hidden>
            <rect y={GROUND} width={width} height={TALL - GROUND} fill="var(--turf)" />
            <rect y={GROUND} width={width} height="5" fill="var(--green)" />
            <rect y={TALL - STRIP} width={width} height={STRIP} fill="var(--turf-edge)" />

            {rows.map((row, i) => {
              const deep = Math.abs(levelOf(row) - GROUND);
              const better = row.against < 0;
              return (
                <motion.rect
                  key={i}
                  x={i * slot + GAP / 2}
                  width={slot - GAP}
                  rx="5"
                  fill={better ? "var(--green)" : "var(--sand)"}
                  initial={{ height: 0, y: GROUND }}
                  animate={{ height: deep, y: better ? GROUND - deep : GROUND }}
                  transition={{ duration: 0.7, ease: EASE, delay: Math.abs(i - par) * 0.05 }}
                />
              );
            })}

            <motion.g
              initial={{ x: middle(par), y: -60 }}
              animate={{ x: middle(par), y: levelOf(rows.at(par) ?? picked) }}
              transition={{ ...SPRUNG, delay: 0.25 }}
            >
              <ellipse rx="6" ry="2" fill="var(--hole)" />
              <path d="M0 0 V-52" stroke="var(--chalk)" strokeWidth="3" strokeLinecap="round" />
              <path d="M1 -53 H42 L37 -41 L42 -29 H1 Z" fill="var(--flag)" />
              <text
                x="19"
                y="-36"
                textAnchor="middle"
                fill="var(--ink)"
                className="tabular text-xs font-extrabold"
              >
                {formatHandicap(index)}
              </text>
            </motion.g>

            {rows.map(
              (row, i) =>
                (slot >= ROOM || (i - at) % 2 === 0) && (
                  <text
                    key={i}
                    x={middle(i)}
                    y={TALL - 9}
                    textAnchor="middle"
                    fill={i === at ? "var(--sun)" : "var(--chalk)"}
                    className={
                      i === at ? "tabular text-sm font-extrabold" : "tabular text-xs font-semibold"
                    }
                  >
                    {row.score}
                  </text>
                ),
            )}

            {/* Chipped from one to the next, over whatever's between them */}
            <motion.g
              initial={false}
              animate={{ x: middle(at) }}
              transition={{ duration: 0.45, ease: "easeInOut" }}
            >
              <motion.circle
                key={at}
                r={BALL}
                fill="var(--chalk)"
                stroke="var(--ink)"
                strokeOpacity="0.35"
                initial={{ cy: rest }}
                animate={{ cy: [rest, rest - 34, rest] }}
                transition={{ duration: 0.45, ease: ["easeOut", "easeIn"] }}
              />
            </motion.g>
          </svg>
        )}

        <input
          type="range"
          min={0}
          max={rows.length - 1}
          value={at}
          onChange={(event) => setOff(Number(event.target.value) - par)}
          aria-label="Score to try"
          aria-valuetext={`${picked.score}. ${words}`}
          // As wide as a score, so the thumb's over the one it's for
          style={{ "--slot": `${slot}px` } as React.CSSProperties}
          className="peer absolute inset-0 z-10 size-full cursor-pointer touch-pan-y appearance-none opacity-0 [&::-moz-range-thumb]:h-full [&::-moz-range-thumb]:w-(--slot) [&::-webkit-slider-thumb]:h-full [&::-webkit-slider-thumb]:w-(--slot) [&::-webkit-slider-thumb]:appearance-none"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-2xl ring-inset peer-focus-visible:ring-3 peer-focus-visible:ring-(--sun)"
        />

        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-3 text-center">
          <p className="tabular text-6xl leading-none display">
            <Counter value={picked.score} from={picked.score} duration={0.35} />
          </p>
          <p className="mx-auto mt-2 w-fit rounded-full bg-(--ink)/55 px-3 py-1 text-xs font-semibold">
            {words}
          </p>
        </div>
      </div>

      <table className="sr-only">
        <caption>What each score would be worth</caption>
        <thead>
          <tr>
            <th scope="col">Score</th>
            <th scope="col">To par</th>
            <th scope="col">Worth</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.score}>
              <th scope="row">{row.score}</th>
              <td>{formatToPar(row.toPar)}</td>
              <td>{worth(row, index)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
