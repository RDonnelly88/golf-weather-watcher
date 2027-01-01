import { AnimatePresence, motion, type TargetAndTransition } from "motion/react";

import { GROUND } from "@/components/scene/world";
import { SWINGS, type Phase } from "@/hooks/useShot";
import { LET_GO, SPRUNG, WHACK } from "@/lib/motion";
import { kitFor, type Look } from "@/lib/scene";
import type { Tone } from "@/lib/scoring";

/** Turns about its own nought, rather than about the middle of whatever's drawn. */
const PIVOT = { transformBox: "view-box", originX: 0, originY: 0 } as const;

/** Back, down through the ball, and round over the other shoulder. */
const THROUGH = [0, 0.48, 0.56, SWINGS.swing.impact, 1];
const SWINGING = {
  arms: { rotate: [0, 128, 134, 0, -152] },
  club: { rotate: [0, 84, 92, 0, -96] },
  body: { rotate: [0, -5, -5, 2, 7] },
} satisfies Record<string, TargetAndTransition>;
/** As far back as somebody can pull it. */
const BACK = { arms: 134, club: 92, body: -5 };
/** From there, wherever they let go. */
const DOWN = {
  arms: { rotate: [null, 0, -152] },
  club: { rotate: [null, 0, -96] },
  body: { rotate: [null, 2, 7] },
} satisfies Record<string, TargetAndTransition>;
const HELD = { arms: { rotate: -152 }, club: { rotate: -96 }, body: { rotate: 7 } };
const ADDRESSED = { arms: { rotate: 0 }, club: { rotate: 0 }, body: { rotate: 0 } };

function posed(phase: Phase, part: keyof typeof HELD, pull: number | null) {
  if (pull !== null) {
    return { animate: { rotate: BACK[part] * pull }, transition: { duration: 0.08 } };
  }
  if (phase === "swing") {
    const { lasts } = SWINGS.swing;
    return { animate: SWINGING[part], transition: { ...WHACK, times: THROUGH, duration: lasts } };
  }
  if (phase === "down") {
    const { lasts, impact } = SWINGS.down;
    const times = [0, impact / lasts, 1];
    return { animate: DOWN[part], transition: { ...LET_GO, times, duration: lasts } };
  }
  // Once they've finished, the club's left where it got to, as it's on its way out of the picture
  const held = phase === "watch" || (phase === "stand" && part !== "body");
  return { animate: held ? HELD[part] : ADDRESSED[part], transition: SPRUNG };
}

function Hat({ hat, blowing }: { hat: "cap" | "bobble" | "gone"; blowing: number }) {
  if (hat === "bobble") {
    return (
      <g>
        <path d="M-10.5 -4 C-11 -16 11 -16 10.5 -4 Z" fill="var(--flag)" />
        <rect x="-11.5" y="-6.5" width="23" height="5" rx="2.5" fill="var(--chalk)" />
        <circle cy="-15" r="4" fill="var(--chalk)" />
      </g>
    );
  }
  const cap = (
    <>
      <path d="M-11 -4 C-12 -14 6 -16 11 -6 Z" fill="var(--tweed)" />
      <path d="M4 -5 L17 -3.5 C17 -6 12 -8 7 -8 Z" fill="var(--tweed-dark)" />
    </>
  );
  if (hat === "cap") return <g>{cap}</g>;
  // Away it goes, still just about in the picture
  return (
    <g transform={`translate(${blowing * 42} -26)`}>
      <g className="scene-tumble">{cap}</g>
    </g>
  );
}

function Brolly({ insideOut }: { insideOut: boolean }) {
  return (
    <motion.g
      style={PIVOT}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      transition={SPRUNG}
    >
      <path d="M0 4 V-44" stroke="var(--tweed-dark)" strokeWidth="2.2" strokeLinecap="round" />
      <g className={insideOut ? "scene-shake" : undefined}>
        {insideOut ? (
          <>
            <path
              d="M0 -38 C-14 -40 -28 -50 -33 -66 C-22 -58 -10 -56 0 -56 C10 -56 22 -58 33 -66 C28 -50 14 -40 0 -38 Z"
              fill="var(--flag)"
            />
            <path
              d="M0 -38 C-6 -44 -9 -50 -10 -57 C-4 -56 4 -56 10 -57 C9 -50 6 -44 0 -38 Z"
              fill="var(--chalk)"
            />
          </>
        ) : (
          <>
            <path
              d="M-38 -38 C-34 -66 34 -66 38 -38 C30 -43 22 -43 13 -38 C5 -43 -5 -43 -13 -38 C-22 -43 -30 -43 -38 -38 Z"
              fill="var(--flag)"
            />
            <path
              d="M-13 -38 C-12 -50 -6 -58 0 -59 C6 -58 12 -50 13 -38 C5 -43 -5 -43 -13 -38 Z"
              fill="var(--chalk)"
            />
          </>
        )}
      </g>
    </motion.g>
  );
}

/** Breath that shows, off whoever's nose this is put on. */
export function Breath() {
  return [0, 1].map((puff) => (
    <circle
      key={puff}
      className="scene-breath"
      style={{ animationDelay: `${-puff * 0.5}s` }}
      cx={4 + puff * 5}
      cy={-puff * 2}
      r={4 - puff * 0.7}
      fill="var(--chalk)"
    />
  ));
}

/** Wound round the neck, with the end of it going wherever the wind is. */
function Scarf({ blowing }: { blowing: number }) {
  return (
    <g>
      <g transform={`translate(${blowing * 8} -29) scale(${blowing} 1)`}>
        <g className="scene-flutter">
          <path d="M0 -3 L21 2 L19 10 L-2 5 Z" fill="var(--tartan)" />
          <path
            d="M6 -1.6 L4.6 6.4 M13 0.1 L11.3 8.1"
            stroke="var(--tartan-line)"
            strokeWidth="3"
            fill="none"
          />
          <path
            d="M21 2.4 l3.4 0.9 M20.3 5.6 l3.4 0.9 M19.5 9 l3.4 0.9"
            stroke="var(--tartan)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
      </g>
      <path
        d="M-10.5 -32 C-5 -28 5 -28 10.5 -32 L11.5 -25 C5 -20.5 -5 -20.5 -11.5 -25 Z"
        fill="var(--tartan)"
      />
      <path
        d="M-5.5 -29.8 L-6.5 -22.6 M1 -29 L1 -21.6 M7.2 -30.2 L8 -23.2"
        stroke="var(--tartan-line)"
        strokeWidth="2.6"
      />
    </g>
  );
}

const HAPPY: TargetAndTransition = {
  y: [0, -15, 0, -9, 0],
  transition: { duration: 0.95, ease: "easeOut" },
};
const ECSTATIC: TargetAndTransition = {
  y: [0, -22, 0, -18, 0],
  rotate: [0, -7, 0, 7, 0],
  transition: { duration: 0.9, ease: "easeOut", repeat: 4 },
};
/** Away up in the air, and back down on the head it came off. */
const THROWN: TargetAndTransition = {
  y: [0, -74, 0],
  rotate: [0, 190, 360],
  transition: { duration: 1.5, times: [0, 0.5, 1], ease: ["easeOut", "easeIn"], repeat: 2 },
};

/**
 * The wee golfer.
 *
 * Facing us, with the flag away to the right. They're dressed for the weather, they take the shot, and how they take
 * the result is the nearest this page comes to having an opinion.
 */
export default function Golfer({
  look,
  phase,
  pull,
  mood,
  party,
  x,
  id,
}: {
  look: Look;
  phase: Phase;
  /** How far back somebody's holding the club, from nought to one. Null when nobody is. */
  pull: number | null;
  /** How the shot turned out. Null until there's been one. */
  mood: Tone | null;
  /** It's gone in. */
  party: boolean;
  x: number;
  id: string;
}) {
  const kit = kitFor(look);
  const standing = phase === "stand";
  const gutted = standing && mood === "poor";
  const chuffed = standing && mood === "good";
  const sleeve = look.temperature < 13 ? "var(--jumper)" : "var(--skin)";

  return (
    <g transform={`translate(${x} ${GROUND})`}>
      <ellipse cy="2" rx="26" ry="4.5" fill="var(--shade)" />

      <motion.g initial={false} animate={party ? ECSTATIC : chuffed ? HAPPY : { y: 0, rotate: 0 }}>
        <g className={kit.shivering ? "scene-shiver" : undefined}>
          {/* Legs: in tartan, or out in the sun */}
          <path
            d="M-4 -40 L-10 -3 M4 -40 L10 -3"
            stroke={kit.shorts ? "var(--skin)" : "var(--tartan)"}
            strokeWidth={kit.shorts ? 6 : 9.5}
            strokeLinecap="round"
          />
          <path
            d="M-4 -40 L-7 -23 M4 -40 L7 -23"
            stroke="var(--tartan)"
            strokeWidth="10.5"
            strokeLinecap="round"
          />
          {!kit.shorts && (
            <path
              d="M-10.5 -32 L-1.5 -30 M-12 -20 L-3.5 -18 M-14 -9 L-5.5 -7 M10.5 -32 L1.5 -30 M12 -20 L3.5 -18 M14 -9 L5.5 -7"
              stroke="var(--tartan-line)"
              strokeWidth="1.8"
            />
          )}
          <path
            d="M-15 0 H-7 M7 0 H15"
            stroke="var(--chalk)"
            strokeWidth="5.5"
            strokeLinecap="round"
          />

          <g transform="translate(0 -40)">
            <motion.g style={PIVOT} initial={false} {...posed(phase, "body", pull)}>
              <path d="M-9 3 L-12 -25 C-12 -32 12 -32 12 -25 L9 3 Z" fill="var(--jumper)" />
              <path
                d="M-4.5 -30 L0 -24 L4.5 -30"
                fill="none"
                stroke="var(--chalk)"
                strokeWidth="2.6"
                strokeLinecap="round"
              />

              {/* Under the chin, so that a beard with ice in it hangs over it */}
              {kit.scarf && <Scarf blowing={look.blowing} />}
              <motion.g
                style={PIVOT}
                initial={false}
                animate={{ rotate: gutted ? 16 : 0, y: gutted ? 3 : 0 }}
                transition={SPRUNG}
              >
                <g transform="translate(0 -41)">
                  <circle r="10.5" fill="var(--skin)" />
                  <path
                    d="M-8 3 C-7 13 7 13 9 3 C6 6 2 4 1 3 C-2 5 -6 6 -8 3 Z"
                    fill="var(--beard)"
                  />
                  {kit.shades ? (
                    <path
                      d="M-4 -3.5 H10 V-1 C10 3 4 3 3.5 -0.5 C3 3 -3.5 3 -4 -1 Z"
                      fill="var(--hole)"
                    />
                  ) : (
                    <>
                      <circle cx="0" cy="-1.5" r="1.4" fill="var(--hole)" />
                      <circle cx="6.5" cy="-1.5" r="1.4" fill="var(--hole)" />
                    </>
                  )}
                  {kit.shivering && (
                    <circle cx="3.6" cy="1.2" r="2.1" fill="var(--flag)" opacity="0.75" />
                  )}
                  {kit.icicles && (
                    <path
                      d="M-6 7.5 l1.3 7.5 l1.7 -5.5 l2 9 l2.1 -9 l1.7 6.5 l2 -8.5 Z"
                      fill="var(--ice)"
                      stroke="var(--shade)"
                      strokeWidth="0.5"
                    />
                  )}
                  {kit.scarf && (
                    <g transform="translate(13 5)">
                      <Breath />
                    </g>
                  )}
                  <motion.g initial={false} animate={party ? THROWN : { y: 0, rotate: 0 }}>
                    <Hat hat={kit.hat} blowing={look.blowing} />
                  </motion.g>
                  {kit.torch && (
                    <g>
                      <linearGradient id={`${id}-beam`}>
                        <stop offset="0" stopColor="var(--sun)" stopOpacity="0.45" />
                        <stop offset="1" stopColor="var(--sun)" stopOpacity="0" />
                      </linearGradient>
                      <path d="M9 -7 L150 -38 L150 50 Z" fill={`url(#${id}-beam)`} />
                      <circle cx="8" cy="-7" r="3" fill="var(--sun)" />
                    </g>
                  )}
                </g>
              </motion.g>

              {/* Both hands on the club, for as long as there's a shot being played */}
              <motion.g
                initial={false}
                animate={{ opacity: standing ? 0 : 1 }}
                transition={{ duration: 0.1 }}
              >
                <g transform="translate(0 -24)">
                  <motion.g style={PIVOT} initial={false} {...posed(phase, "arms", pull)}>
                    <g transform="translate(3 27)">
                      <motion.g style={PIVOT} initial={false} {...posed(phase, "club", pull)}>
                        <path
                          d="M0 -3 L9 35"
                          stroke="var(--steel)"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                        <path
                          d="M8 33 L16 36.5 L9 38 Z"
                          fill="var(--steel)"
                          stroke="var(--steel)"
                          strokeWidth="1.5"
                          strokeLinejoin="round"
                        />
                      </motion.g>
                    </g>
                    <path
                      d="M-11 1 L3 27 L11 1"
                      fill="none"
                      stroke={sleeve}
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M-11 1 L-7 8 M11 1 L8.5 8"
                      stroke="var(--jumper)"
                      strokeWidth="7.5"
                      strokeLinecap="round"
                    />
                    <circle cx="3" cy="27" r="4" fill="var(--chalk)" />
                  </motion.g>
                </g>
              </motion.g>

              {/* And afterwards, one leaning on it and the other free to say something */}
              <motion.g
                initial={false}
                animate={{ opacity: standing ? 1 : 0 }}
                transition={{ duration: 0.1 }}
              >
                <path
                  d="M21 1 L24 39 L31 40"
                  fill="none"
                  stroke="var(--steel)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path
                  d="M11 -23 L19 -12 L21 1"
                  fill="none"
                  stroke={sleeve}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M11 -23 L15 -18"
                  stroke="var(--jumper)"
                  strokeWidth="7.5"
                  strokeLinecap="round"
                />
                <circle cx="21" cy="1" r="3.6" fill="var(--chalk)" />
                <FreeArm brolly={kit.brolly} mood={standing ? mood : null} sleeve={sleeve} />
              </motion.g>
            </motion.g>
          </g>
        </g>
      </motion.g>
    </g>
  );
}

/** Holding the brolly if it's wet. Otherwise up in the air, on the hip, or over the eyes. */
function FreeArm({
  brolly,
  mood,
  sleeve,
}: {
  brolly: "up" | "inside out" | null;
  mood: Tone | null;
  sleeve: string;
}) {
  const reach = brolly
    ? { x: -9, y: -25, elbowX: -21, elbowY: -12 }
    : {
        good: { x: -20, y: -62, elbowX: -22, elbowY: -38 },
        fair: { x: -11, y: -3, elbowX: -23, elbowY: -11 },
        poor: { x: 2, y: -44, elbowX: -20, elbowY: -36 },
      }[mood ?? "fair"];

  return (
    <g>
      <AnimatePresence>
        {brolly && mood && (
          <g key={brolly} transform={`translate(${reach.x} ${reach.y})`}>
            <Brolly insideOut={brolly === "inside out"} />
          </g>
        )}
      </AnimatePresence>
      <motion.path
        initial={false}
        animate={{ d: `M-11 -23 L${reach.elbowX} ${reach.elbowY} L${reach.x} ${reach.y}` }}
        transition={SPRUNG}
        fill="none"
        stroke={sleeve}
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <motion.circle
        initial={false}
        animate={{ cx: reach.x, cy: reach.y }}
        transition={SPRUNG}
        r="3.8"
        fill="var(--chalk)"
      />
    </g>
  );
}
