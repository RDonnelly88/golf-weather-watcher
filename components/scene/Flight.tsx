import { motion, useReducedMotion, useTransform, type MotionValue } from "motion/react";

import { GROUND, across, type World } from "@/components/scene/world";
import type { Phase } from "@/hooks/useShot";
import { EASE, SPRUNG } from "@/lib/motion";
import { ballAt, resultOf, type Lie, type Shot } from "@/lib/scene";

/** The air the ball needs above it, so it never leaves the picture. */
const HEADROOM = 24;

/** What's thrown up where it comes down, as an angle and a distance. */
const BITS = [
  [-150, 20],
  [-120, 30],
  [-100, 24],
  [-85, 36],
  [-70, 26],
  [-50, 30],
  [-30, 18],
] as const;
const PAPER = ["var(--flag)", "var(--sun)", "var(--chalk)", "var(--sky-day-3)"];

function Landing({ lie, x }: { lie: Lie; x: number }) {
  if (lie === "fairway" || lie === "green" || lie === "lost") return null;
  const party = lie === "hole";
  const size = party ? 2 : 1;

  return (
    <g transform={`translate(${x} ${GROUND})`}>
      {lie === "burn" &&
        [0, 0.25].map((delay) => (
          <motion.ellipse
            key={delay}
            fill="none"
            stroke="var(--chalk)"
            strokeWidth="1.5"
            initial={{ rx: 2, ry: 1, opacity: 0.9 }}
            animate={{ rx: 20, ry: 6, opacity: 0 }}
            transition={{ duration: 1.1, delay, ease: EASE }}
          />
        ))}
      {BITS.map(([angle, far], i) => {
        const sideways = Math.cos((angle * Math.PI) / 180) * far * size;
        const up = Math.sin((angle * Math.PI) / 180) * far * size;
        return (
          <motion.circle
            key={angle}
            r={party ? 2.6 : 2.2}
            fill={party ? PAPER[i % PAPER.length] : lie === "burn" ? "var(--burn)" : "var(--sand)"}
            initial={{ x: 0, y: 0, opacity: 1 }}
            animate={{ x: [0, sideways * 0.7, sideways], y: [0, up, 4], opacity: [1, 1, 0] }}
            transition={{ duration: party ? 1.3 : 0.75, ease: "easeOut" }}
          />
        );
      })}
    </g>
  );
}

/** The ball, the line it took, and whatever it lands in. */
export default function Flight({
  flight,
  phase,
  shot,
  world,
  top,
  own = false,
}: {
  flight: MotionValue<number>;
  phase: Phase;
  shot: Shot;
  world: World;
  top: number;
  /** Somebody hit this one themselves, so it isn't the score and says how near it got instead. */
  own?: boolean;
}) {
  const still = useReducedMotion();
  const from = world.ball;
  const reach = across(world, shot.along) - from;
  // Further means higher, up to the top of the picture
  const height = Math.min(GROUND - top - HEADROOM, 80 + reach * 0.5);

  const x = useTransform(flight, (time) => from + reach * ballAt(time, shot.lie).along);
  const y = useTransform(flight, (time) => GROUND - 2 - height * ballAt(time, shot.lie).up);
  // One curve, drawn as far as the ball has got
  const line = useTransform(flight, (time) => {
    const { along, up } = ballAt(Math.min(time, 0.72), shot.lie);
    const carried = reach * ballAt(0.72, shot.lie).along;
    const through = carried === 0 ? 0 : (reach * along) / carried;
    const control = `${from + (carried / 2) * through} ${GROUND - 2 - 2 * height * through}`;
    return `M${from} ${GROUND - 2} Q${control} ${from + reach * along} ${GROUND - 2 - height * up}`;
  });

  const gone = phase === "stand" && (shot.lie === "burn" || shot.lie === "hole");

  return (
    <g>
      <motion.path
        d={line}
        fill="none"
        stroke="var(--chalk)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="0.1 7"
        opacity="0.75"
      />
      {!gone && (
        <motion.circle
          cx={x}
          cy={y}
          r="3.6"
          fill={own ? "var(--sun)" : "var(--chalk)"}
          stroke="var(--shade)"
          strokeWidth="0.8"
        />
      )}
      {phase === "stand" && !still && <Landing lie={shot.lie} x={from + reach} />}
      {phase === "stand" && own && (
        <motion.text
          x={Math.min(from + reach, world.width - 34)}
          y={GROUND + 26}
          textAnchor="middle"
          className="text-[13px] font-extrabold"
          fill="var(--sun)"
          stroke="var(--ink)"
          strokeWidth="3"
          paintOrder="stroke"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRUNG}
        >
          {resultOf(shot).short}
        </motion.text>
      )}
    </g>
  );
}
