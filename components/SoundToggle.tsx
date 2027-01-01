"use client";

import { Volume2, VolumeX } from "lucide-react";

/** Sound, which is off until somebody wants it. */
export default function SoundToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const Icon = on ? Volume2 : VolumeX;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label="Sound"
      title={on ? "Turn the sound off" : "Turn the sound on"}
      onClick={onToggle}
      className="focus-ring relative flex size-9 shrink-0 items-center justify-center rounded-full glass after:absolute after:-inset-1"
    >
      <Icon className="size-4" aria-hidden />
    </button>
  );
}
