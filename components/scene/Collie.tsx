import { Breath } from "@/components/scene/Golfer";

/** A wet dog's spray, as an angle and a distance. */
const SPRAY = [
  [-160, 26],
  [-130, 32],
  [-105, 30],
  [-75, 30],
  [-50, 32],
  [-20, 26],
] as const;

/** A leg that swings from the top, white to the elbow. `beat` is where in the stride it starts. */
function Leg({ x, beat, running, far }: { x: number; beat: number; running: boolean; far?: true }) {
  return (
    <g transform={`translate(${x} -10)`}>
      <g
        className={running ? "scene-run" : undefined}
        style={{ animationDelay: `${-beat * 0.3}s` }}
      >
        {/* As far up as down, so that it turns about its top */}
        <circle r="11" fill="none" />
        <path
          d="M0 -1 V9.5 H1.6"
          stroke={far ? "var(--merle)" : "var(--fleece)"}
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </g>
    </g>
  );
}

/**
 * A blue merle collie, side on and facing right.
 *
 * Grey with black patches, a white blaze, chest and legs, and a tail that's mostly feathers.
 */
export default function Collie({
  running,
  wet,
  coat,
}: {
  running: boolean;
  wet: boolean;
  /** It's cold enough for one, and for breath to show. */
  coat: boolean;
}) {
  return (
    <g>
      <Leg x={-9} beat={0.5} running={running} far />
      <Leg x={8} beat={0} running={running} far />

      <g className={wet && !running ? "scene-shake-dry" : undefined}>
        <g transform="translate(-13 -18)">
          <g className="scene-wag" style={{ transformOrigin: "center" }}>
            <circle r="18" fill="none" />
            <path
              d="M1 3 C-7 4 -14 -1 -15 -12 L-12 -9 L-12.5 -14 L-9 -9 L-8 -12 C-7 -7 -4 -4 2 -3 Z"
              fill="var(--merle-dark)"
            />
            <path
              d="M-15 -12 L-12 -9 L-12.5 -14 L-10.5 -11 C-11 -7 -13 -7 -14 -8 Z"
              fill="var(--merle)"
            />
          </g>
        </g>

        {/* Body, with the coat hanging off it */}
        <path
          d="M-14 -17 C-13 -23 -4 -22 7 -22 L11 -9 L7 -8 L5 -5.5 L2 -8 L-1 -5 L-4 -7.5 L-8 -5 L-10 -8 L-14 -7 C-16 -11 -15 -14 -14 -17 Z"
          fill="var(--merle)"
        />
        <path
          d="M-14 -17 C-12 -22 -6 -22 -3 -21.5 C-4 -17 -8 -18 -9 -14 C-11 -13 -13 -12 -14.5 -12 Z M0 -21.8 C4 -22 6 -20 4 -17 C2 -15 -1 -18 0 -21.8 Z M-5 -12 C-2 -14 1 -12 0 -9 C-2 -7 -6 -9 -5 -12 Z"
          fill="var(--merle-dark)"
        />
        {/* Chest */}
        <path
          d="M5 -23 C11 -24 15 -18 14 -12 L12 -12.5 L11.5 -8 L9 -10 L7 -6.5 L5.5 -10 C3 -13 3 -19 5 -23 Z"
          fill="var(--fleece)"
        />

        {coat && (
          <g>
            <path
              d="M-14.5 -17.5 C-13 -23.6 -4 -23.2 6 -23.4 L9 -11.5 C2 -9.6 -8 -9.6 -14.8 -11 Z"
              fill="var(--tartan)"
            />
            <path
              d="M-9.5 -22 L-10.2 -10.4 M-2.5 -22.9 L-2.5 -10 M4 -23 L5.6 -10.8 M-14.6 -15.5 C-6 -17 2 -17 7.8 -16.6"
              stroke="var(--tartan-line)"
              strokeWidth="1.3"
              fill="none"
            />
            <path
              d="M6 -23.6 L9.2 -11.4"
              stroke="var(--fleece)"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Head */}
        <path
          d="M5 -33 L3.5 -42 L10 -36 Z M12 -35.5 L15.5 -42.5 L17 -33 Z"
          fill="var(--merle-dark)"
        />
        <path
          d="M3.5 -29 C3 -35 8 -37.5 12 -37 C17 -36.5 18.5 -33 18 -29 C17 -23 13 -21 9 -21 C6 -21 4 -24 3.5 -29 Z"
          fill="var(--merle)"
        />
        <path d="M3.5 -30 L2 -25 L5 -26 L5 -22.5 L8 -25 Z" fill="var(--merle-dark)" />
        {/* Patches round the eyes, and the blaze between them */}
        <path
          d="M7 -32 C9 -34 12 -33 12 -30 C12 -27 8 -27 7 -29 Z M15 -33 C17.5 -33 18.5 -30 17.5 -28 C16 -27 14.5 -30 15 -33 Z"
          fill="var(--merle-dark)"
        />
        <path
          d="M12 -37 L14.5 -36.7 C14.3 -33 15 -30 17 -28.6 C21 -28 23 -26.5 22.5 -24.5 C22 -22 15 -21 11 -22.5 C10 -26 13 -29 12.9 -32 Z"
          fill="var(--fleece)"
        />
        <ellipse cx="22.4" cy="-26.6" rx="2.1" ry="1.7" fill="var(--hole)" />
        <circle cx="10.2" cy="-30.3" r="1.5" fill="var(--hound-eye)" />
        <circle cx="10.5" cy="-30.4" r="0.8" fill="var(--hole)" />
        <path
          d="M14.5 -23.6 C17 -23 19 -23.4 20.5 -24.2"
          fill="none"
          stroke="var(--hole)"
          strokeWidth="0.8"
          strokeLinecap="round"
        />
        {coat && !running && (
          <g transform="translate(24 -23) scale(0.8)">
            <Breath />
          </g>
        )}
      </g>

      <Leg x={-11} beat={0} running={running} />
      <Leg x={10} beat={0.5} running={running} />

      {wet && !running && (
        <g className="scene-spray" stroke="var(--rain)" strokeWidth="2" strokeLinecap="round">
          {SPRAY.map(([angle, far]) => {
            const across = Math.cos((angle * Math.PI) / 180);
            const up = Math.sin((angle * Math.PI) / 180);
            return (
              <path key={angle} d={`M${across * far} ${up * far - 14} l${across * 4} ${up * 4}`} />
            );
          })}
        </g>
      )}
    </g>
  );
}
