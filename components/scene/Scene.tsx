"use client";

import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";

import Aim from "@/components/scene/Aim";
import Dog from "@/components/scene/Dog";
import Flight from "@/components/scene/Flight";
import Golfer from "@/components/scene/Golfer";
import HoleInOne from "@/components/scene/HoleInOne";
import Land from "@/components/scene/Land";
import Sky from "@/components/scene/Sky";
import Weather from "@/components/scene/Weather";
import { HORIZON, TALL, worldOf } from "@/components/scene/world";
import YourGo from "@/components/scene/YourGo";
import { useShot } from "@/hooks/useShot";
import { useSize } from "@/hooks/useSize";
import { useSounds } from "@/hooks/useSounds";
import { cn } from "@/lib/cn";
import { CHANGE } from "@/lib/motion";
import { FEELINGS, kitFor, ownShot, resultOf, shotFor, type Look, type Shot } from "@/lib/scene";
import { toneFor } from "@/lib/scoring";

/**
 * The hole, in the weather, with somebody playing it.
 *
 * The drawing's hidden from screen readers: it's the score and the forecast, and both are written beside it. Where
 * `live` lets somebody hit one themselves, that's a button, and how it went is said out loud.
 */
export default function Scene({
  look,
  score,
  shot,
  top = 0,
  bottom = TALL,
  live = false,
  sound = false,
  latitude,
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
  /** Whether it's for playing with, rather than only for looking at. */
  live?: boolean;
  sound?: boolean;
  /** Where the course is, for the sun and the moon. */
  latitude: number;
  className?: string;
}) {
  const id = useId();
  const { ref, size } = useSize<HTMLDivElement>();
  const scored = useShot(score === null ? null : shot, "swing");

  /** How far back the club's being held. Null when nobody's got hold of it. */
  const [pull, setPull] = useState<number | null>(null);
  const [hit, setHit] = useState<{ of: string | null; go: number; shot: Shot } | null>(null);
  // A different round's a new ball
  const own = hit?.of === shot ? hit : null;
  const practice = useShot(own && `${own.of} ${own.go}`, "down");

  const height = bottom - top;
  const scale = size ? size.height / height : 1;
  const world = worldOf(size ? size.width / scale : TALL);
  const landed = score === null ? null : shotFor(score);

  // Whoever's playing, the golfer and the dog are watching the last ball that was hit
  const playing = own ? practice : scored;
  const phase = pull === null ? playing.phase : "address";
  const ball = own?.shot ?? landed;
  const mood = own ? FEELINGS[own.shot.lie] : score === null ? null : toneFor(score);
  const party = live && phase === "stand" && ball?.lie === "hole";
  useSounds(sound, { phase, lie: ball?.lie ?? null, look });

  const gloom = Math.max(look.night * 0.62, look.cloud > 0.6 ? (look.cloud - 0.6) * 0.6 : 0);

  return (
    <div ref={ref} className={cn("overflow-hidden bg-(--turf)", className)}>
      {/* Nothing until it's been measured, so it's never drawn at one width and then jumps to another */}
      {size && (
        <svg viewBox={`0 0 ${world.width} ${height}`} className="block h-full w-full" aria-hidden>
          <g transform={`translate(0 ${-top})`}>
            <Sky look={look} world={world} top={top} latitude={latitude} id={id} />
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
              pull={pull}
              mood={mood}
              party={party}
              x={world.tee}
              id={id}
            />
            <Dog
              phase={phase}
              shot={ball}
              world={world}
              pleased={phase === "stand" && mood === "good"}
              party={party}
              wet={look.rain > 0 || look.snow}
              coat={kitFor(look).scarf}
            />
            {landed && (
              <Flight
                flight={scored.flight}
                phase={scored.phase}
                shot={landed}
                world={world}
                top={top}
              />
            )}
            {own && pull === null && (
              <Flight
                flight={practice.flight}
                phase={practice.phase}
                shot={own.shot}
                world={world}
                top={top}
                own
              />
            )}
            {pull !== null && <Aim pull={pull} world={world} />}
            <Weather look={look} world={world} id={id} />
            <AnimatePresence>{party && <HoleInOne key="party" world={world} />}</AnimatePresence>
          </g>
        </svg>
      )}
      {live && size && scored.phase === "stand" && (
        <YourGo
          world={world}
          scale={scale}
          had={hit !== null || pull !== null}
          onPull={setPull}
          onHit={(back) => setHit({ of: shot, go: (hit?.go ?? 0) + 1, shot: ownShot(back, look) })}
        />
      )}
      {live && (
        <output className="sr-only">
          {own && practice.phase === "stand" && resultOf(own.shot).full}
        </output>
      )}
    </div>
  );
}
