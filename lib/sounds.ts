import type { Lie } from "@/lib/scene";

/**
 * What it all sounds like.
 *
 * Every sound's made here out of hiss and hum rather than played from a recording, so there's nothing to download and
 * nothing to ask anybody's permission for.
 */

type Part = {
  /** What it's made from. Hiss is every note at once, which is what wind, water and sand are. */
  of: "hiss" | OscillatorType;
  /** The note it starts on and the one it gets to, in Hz. */
  from: number;
  to: number;
  /** Seconds. */
  at: number;
  lasts: number;
  /** Nought to one. */
  loud: number;
};

const SOUNDS = {
  whack: [
    { of: "hiss", from: 2600, to: 900, at: 0, lasts: 0.07, loud: 0.9 },
    { of: "triangle", from: 340, to: 90, at: 0, lasts: 0.1, loud: 0.5 },
  ],
  splash: [
    { of: "hiss", from: 1100, to: 300, at: 0, lasts: 0.55, loud: 0.8 },
    { of: "hiss", from: 3400, to: 1400, at: 0.05, lasts: 0.4, loud: 0.4 },
    { of: "sine", from: 480, to: 1100, at: 0.3, lasts: 0.09, loud: 0.2 },
    { of: "sine", from: 420, to: 900, at: 0.45, lasts: 0.08, loud: 0.14 },
  ],
  thud: [
    { of: "hiss", from: 700, to: 200, at: 0, lasts: 0.22, loud: 0.9 },
    { of: "hiss", from: 3800, to: 2400, at: 0.08, lasts: 0.3, loud: 0.16 },
  ],
  bounce: [
    { of: "sine", from: 170, to: 80, at: 0, lasts: 0.1, loud: 0.5 },
    { of: "sine", from: 150, to: 80, at: 0.24, lasts: 0.07, loud: 0.25 },
  ],
  holed: [
    { of: "triangle", from: 1250, to: 1100, at: 0, lasts: 0.05, loud: 0.5 },
    { of: "triangle", from: 950, to: 850, at: 0.08, lasts: 0.05, loud: 0.4 },
    { of: "triangle", from: 1100, to: 950, at: 0.15, lasts: 0.04, loud: 0.3 },
    { of: "sine", from: 260, to: 120, at: 0.2, lasts: 0.14, loud: 0.6 },
    // The crowd
    { of: "hiss", from: 700, to: 1300, at: 0.35, lasts: 2.6, loud: 0.5 },
    // And the gulls
    { of: "triangle", from: 1500, to: 900, at: 0.9, lasts: 0.3, loud: 0.12 },
    { of: "triangle", from: 1600, to: 950, at: 1.25, lasts: 0.3, loud: 0.12 },
    { of: "triangle", from: 1550, to: 850, at: 1.6, lasts: 0.45, loud: 0.12 },
  ],
  bark: [
    { of: "sawtooth", from: 620, to: 260, at: 0, lasts: 0.11, loud: 0.14 },
    { of: "hiss", from: 1400, to: 700, at: 0, lasts: 0.09, loud: 0.25 },
    { of: "sawtooth", from: 660, to: 280, at: 0.22, lasts: 0.12, loud: 0.14 },
    { of: "hiss", from: 1400, to: 700, at: 0.22, lasts: 0.1, loud: 0.25 },
  ],
  thunder: [
    { of: "hiss", from: 240, to: 60, at: 0, lasts: 2.8, loud: 1 },
    { of: "hiss", from: 500, to: 90, at: 0.15, lasts: 1.2, loud: 0.7 },
  ],
} as const satisfies Record<string, readonly Part[]>;

type Sound = keyof typeof SOUNDS;

/** What a ball sounds like where it finishes. One that's lost is never heard of again. */
export const LANDING: Record<Lie, Sound | null> = {
  burn: "splash",
  bunker: "thud",
  fairway: "bounce",
  green: "bounce",
  hole: "holed",
  lost: null,
};

/** Nothing here's meant to be any louder than a page should be. */
const VOLUME = 0.5;

/** The noise under everything: what it's tuned to, and how loud it is when there's as much of it as there gets. */
const WIND = { note: 420, most: 0.34, at: 45 } as const;
const RAIN = { note: 5200, most: 0.3, at: 3 } as const;

/** Somewhere to make a noise. Silent until the browser's let it start, which it does once somebody's pressed something. */
export function soundscape() {
  const context = new AudioContext();
  const out = new GainNode(context, { gain: VOLUME });
  out.connect(context.destination);

  const hiss = new AudioBuffer({ length: context.sampleRate * 3, sampleRate: context.sampleRate });
  const samples = hiss.getChannelData(0);
  for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;

  function constant(note: number, width: number) {
    const source = new AudioBufferSourceNode(context, { buffer: hiss, loop: true });
    const filter = new BiquadFilterNode(context, { type: "bandpass", frequency: note, Q: width });
    const level = new GainNode(context, { gain: 0 });
    source.connect(filter).connect(level).connect(out);
    source.start();
    return { filter, level };
  }
  const wind = constant(WIND.note, 0.8);
  const rain = constant(RAIN.note, 0.4);

  // Wind comes and goes, so its note wanders up and down
  const wander = new OscillatorNode(context, { frequency: 0.13 });
  const reach = new GainNode(context, { gain: 160 });
  wander.connect(reach).connect(wind.filter.frequency);
  wander.start();

  return {
    play(sound: Sound, after = 0) {
      for (const part of SOUNDS[sound]) {
        const start = context.currentTime + after + part.at;
        const end = start + part.lasts;
        const level = new GainNode(context, { gain: 0 });
        level.connect(out);
        level.gain.setValueAtTime(0.0001, start);
        level.gain.exponentialRampToValueAtTime(part.loud, start + Math.min(0.4, part.lasts * 0.1));
        level.gain.exponentialRampToValueAtTime(0.0001, end);

        if (part.of === "hiss") {
          const source = new AudioBufferSourceNode(context, { buffer: hiss, loop: true });
          const filter = new BiquadFilterNode(context, { type: "bandpass", Q: 0.9 });
          filter.frequency.setValueAtTime(part.from, start);
          filter.frequency.exponentialRampToValueAtTime(part.to, end);
          source.connect(filter).connect(level);
          source.start(start);
          source.stop(end);
        } else {
          const source = new OscillatorNode(context, { type: part.of });
          source.frequency.setValueAtTime(part.from, start);
          source.frequency.exponentialRampToValueAtTime(part.to, end);
          source.connect(level);
          source.start(start);
          source.stop(end);
        }
      }
    },
    /** The weather, which goes on for as long as it does. */
    weather({ gust, rain: falling }: { gust: number; rain: number }) {
      const loud = (share: number, most: number) => Math.min(1, share) ** 1.5 * most;
      const soon = context.currentTime + 0.1;
      wind.level.gain.setTargetAtTime(loud(gust / WIND.at, WIND.most), soon, 0.6);
      rain.level.gain.setTargetAtTime(loud(falling / RAIN.at, RAIN.most), soon, 0.6);
    },
    wake: () => void context.resume(),
    sleep: () => void context.suspend(),
    close: () => void context.close(),
  };
}
