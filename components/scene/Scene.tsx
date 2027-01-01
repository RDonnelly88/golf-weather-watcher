"use client";

import { motion } from "motion/react";
import { useId } from "react";

import Dog from "@/components/scene/Dog";
import Flight from "@/components/scene/Flight";
import Golfer from "@/components/scene/Golfer";
import Land from "@/components/scene/Land";
import Sky from "@/components/scene/Sky";
import Weather from "@/components/scene/Weather";
import { HORIZON, TALL, worldOf } from "@/components/scene/world";
import { useShot } from "@/hooks/useShot";
import { useSize } from "@/hooks/useSize";
import { cn } from "@/lib/cn";
import { CHANGE } from "@/lib/motion";
import { shotFor, type Look } from "@/lib/scene";
import { toneFor } from "@/lib/scoring";

/**
 * The hole, in the weather, with somebody playing it.
 *
 * Hidden from screen readers: it's the score and the forecast drawn, and both are written beside it.
 */
export default function Scene({
  look,
  score,
  shot,
  top = 0,
  bottom = TALL,
  className,
}: {
  look: Look;
  /** What the shot's worth. Null while there's no answer, and the golfer waits. */
  score: number | null;
  /** Changes when there's a new shot to play. */
  shot: string | null;
  /** The part of the drawing to show, for somewhere there isn't room for all of its sky. */
  top?: number;
  bottom?: number;
  className?: string;
}) {
  const id = useId();
  const { ref, size } = useSize<HTMLDivElement>();
  const { phase, flight } = useShot(score === null ? null : shot);

  const height = bottom - top;
  const world = worldOf(size ? (height * size.width) / size.height : TALL);
  const landed = score === null ? null : shotFor(score);
  const gloom = Math.max(look.night * 0.62, look.cloud > 0.6 ? (look.cloud - 0.6) * 0.6 : 0);

  return (
    <div ref={ref} className={cn("overflow-hidden bg-(--turf)", className)} aria-hidden>
      {/* Nothing until it's been measured, so it's never drawn at one width and then jumps to another */}
      {size && (
        <svg viewBox={`0 0 ${world.width} ${height}`} className="block h-full w-full">
          <g transform={`translate(0 ${-top})`}>
            <Sky look={look} world={world} top={top} id={id} />
            <Land look={look} world={world} id={id} />
            <motion.rect
              y={HORIZON}
              width={world.width}
              height={TALL - HORIZON}
              fill="var(--gloom)"
              initial={false}
              animate={{ opacity: gloom }}
              transition={CHANGE}
            />
            <Golfer
              look={look}
              phase={phase}
              mood={score === null ? null : toneFor(score)}
              x={world.tee}
              id={id}
            />
            <Dog
              phase={phase}
              shot={landed}
              world={world}
              pleased={phase === "stand" && score !== null && toneFor(score) === "good"}
              wet={look.rain > 0 || look.snow}
            />
            {landed && (
              <Flight flight={flight} phase={phase} shot={landed} world={world} top={top} />
            )}
            <Weather look={look} world={world} id={id} />
          </g>
        </svg>
      )}
    </div>
  );
}
