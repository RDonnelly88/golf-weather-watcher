"use client";

import { useEffect, useRef, useState } from "react";

import { SWINGS, type Phase } from "@/hooks/useShot";
import type { Look, Lie } from "@/lib/scene";
import { LANDING, soundscape } from "@/lib/sounds";

const STORAGE_KEY = "golf-weather-watcher-sound";

/** Whether somebody's asked for sound. Nobody's given it until they have. */
export function useSoundChoice() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    setOn(localStorage.getItem(STORAGE_KEY) === "on");
  }, []);

  return {
    on,
    toggle: () => {
      setOn(!on);
      if (on) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, "on");
    },
  };
}

/** What counts as somebody pressing something, which a browser wants before it'll make a noise. */
const PRESSES = ["click", "pointerup", "keydown"] as const;

/** Plays what's going on in the picture, for as long as it's wanted and the page is being looked at. */
export function useSounds(
  on: boolean,
  { phase, lie, look }: { phase: Phase; lie: Lie | null; look: Look },
) {
  const playing = useRef<ReturnType<typeof soundscape> | null>(null);
  const falling = look.snow ? 0 : look.rain;
  const { gust, storm } = look;

  useEffect(() => {
    if (!on) return;
    const sounds = soundscape();
    playing.current = sounds;
    const seen = () => (document.hidden ? sounds.sleep() : sounds.wake());
    for (const press of PRESSES) document.addEventListener(press, sounds.wake, { once: true });
    document.addEventListener("visibilitychange", seen);
    return () => {
      for (const press of PRESSES) document.removeEventListener(press, sounds.wake);
      document.removeEventListener("visibilitychange", seen);
      playing.current = null;
      sounds.close();
    };
  }, [on]);

  useEffect(() => {
    playing.current?.weather({ gust, rain: falling });
  }, [on, gust, falling]);

  useEffect(() => {
    if (storm) playing.current?.play("thunder");
  }, [on, storm]);

  useEffect(() => {
    const sounds = playing.current;
    if (phase === "swing" || phase === "down") {
      const { impact } = SWINGS[phase];
      sounds?.play("whack", impact);
      // And away goes the dog
      sounds?.play("bark", impact + 0.45);
    }
    const landing = phase === "stand" && lie && LANDING[lie];
    if (landing) sounds?.play(landing);
  }, [phase, lie]);
}
