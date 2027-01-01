import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useState } from "react";

import Collie from "@/components/scene/Collie";
import { GROUND, across, hazard, type World } from "@/components/scene/world";
import type { Phase } from "@/hooks/useShot";
import type { Shot } from "@/lib/scene";

/** From between the feet to the end of the nose, and a bit to spare. */
const NOSE = 25;
/** The paws' share of that, which is what has to be on dry land. */
const PAWS = 14;
/** How high to go over the burn or the bunker, which aren't for running through. */
const LEAP = 30;
/** Drawing units a second, and the longest anybody has to wait for it. */
const PACE = 230;
const LONGEST = 1.9;

const leaps = (world: World) => [hazard(world, "burn"), hazard(world, "bunker")];

/**
 * Where the dog waits, and which way it's looking.
 *
 * Behind the ball, or behind whatever it's gone into. If that'd be on the golfer's feet, or standing in the burn or the
 * bunker, it's gone past to the first dry land and turned round.
 */
function besideBall(world: World, { lie, along }: Shot) {
  const ball = across(world, along);
  const spot = lie === "burn" || lie === "bunker" ? hazard(world, lie) : { from: ball, to: ball };
  const x = spot.from - NOSE;
  const inTheWay = (at: number) =>
    leaps(world).find(({ from, to }) => at > from - PAWS && at < to + PAWS);
  if (x - NOSE >= world.ball && !inTheWay(x)) return { x, looking: 1 };

  // On a phone the bunker's so near the burn that there's no room between them
  const past = spot.to + NOSE;
  return { x: (inTheWay(past)?.to ?? spot.to) + NOSE, looking: -1 };
}

/**
 * The dog, who thinks the ball's for them.
 *
 * Waits by the golfer, goes after it once it's hit, and stands over wherever it finished.
 */
export default function Dog({
  phase,
  shot,
  world,
  pleased,
  party,
  wet,
  coat,
}: {
  phase: Phase;
  /** Where the ball's going. Null until there's a shot. */
  shot: Shot | null;
  world: World;
  pleased: boolean;
  /** It's gone in, and it's the best day there's ever been. */
  party: boolean;
  wet: boolean;
  coat: boolean;
}) {
  const still = useReducedMotion();
  const home = world.tee - 34;
  const after = phase === "watch" || phase === "stand";
  const { x: to, looking } = after && shot ? besideBall(world, shot) : { x: home, looking: 1 };

  const x = useMotionValue(to);
  const [running, setRunning] = useState(false);
  const [facing, setFacing] = useState(looking);

  useEffect(() => {
    const far = to - x.get();
    if (still || Math.abs(far) < 1) {
      x.set(to);
      setFacing(looking);
      return;
    }
    setRunning(true);
    setFacing(Math.sign(far));
    const run = animate(x, to, {
      duration: Math.min(LONGEST, Math.max(0.35, Math.abs(far) / PACE)),
      ease: "easeInOut",
      onComplete: () => {
        setRunning(false);
        setFacing(looking);
      },
    });
    return () => run.stop();
  }, [to, looking, x, still]);

  // Up and over, going by where they are rather than when, so it's in the right place at any speed and either way
  const y = useTransform(x, (at) => {
    const over = leaps(world).find(({ from, to: end }) => at > from - PAWS && at < end + PAWS);
    if (!over) return 0;
    const through = (at - (over.from - PAWS)) / (over.width + PAWS * 2);
    return -4 * LEAP * through * (1 - through);
  });

  return (
    <g transform={`translate(0 ${GROUND + 1})`}>
      <motion.g style={{ x }}>
        <ellipse cx="0" cy="0.5" rx="19" ry="3" fill="var(--shade)" />
      </motion.g>
      <motion.g style={{ x, y }}>
        <motion.g
          initial={false}
          animate={{ y: pleased && !running ? [0, -12, 0, -7, 0] : 0 }}
          transition={{ duration: 0.9, ease: "easeOut", repeat: party ? 4 : 0 }}
        >
          <g transform={`scale(${facing} 1)`}>
            <Collie running={running} wet={wet} coat={coat} />
          </g>
        </motion.g>
      </motion.g>
    </g>
  );
}
