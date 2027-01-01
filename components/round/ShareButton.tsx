"use client";

import { Check, Share2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

import type { RoundSettings } from "@/hooks/useRoundSettings";
import { SPRUNG } from "@/lib/motion";
import { roundQuery, whenOf } from "@/lib/share";

/** How long it says it's been copied for. */
const COPIED_MS = 2200;

/** Sends the round to somebody: with the phone's own list of who to, or by copying the link where there isn't one. */
export default function ShareButton({ settings }: { settings: RoundSettings }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const done = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(done);
  }, [copied]);

  async function share() {
    const url = `${window.location.origin}/round?${roundQuery(settings)}`;
    const title = `${settings.course.name}, ${whenOf(settings)}`;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      }
    } catch {
      // They closed the list without choosing anybody, which is an answer
    }
  }

  const Icon = copied ? Check : Share2;
  return (
    <button
      type="button"
      onClick={() => void share()}
      className="focus-ring relative flex h-9 items-center gap-1.5 rounded-full glass px-3 text-xs font-semibold after:absolute after:-inset-1"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={copied ? "copied" : "share"}
          initial={{ scale: 0.3, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={SPRUNG}
        >
          <Icon className="size-3.5" aria-hidden />
        </motion.span>
      </AnimatePresence>
      <span aria-live="polite" className={copied ? undefined : "max-sm:sr-only"}>
        {copied ? "Copied" : "Share"}
      </span>
    </button>
  );
}
