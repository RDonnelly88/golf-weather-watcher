"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";

import ShotChart from "@/components/handicap/ShotChart";
import ShotSum from "@/components/handicap/ShotSum";
import TeeSetForm from "@/components/handicap/TeeSetForm";
import Working from "@/components/handicap/Working";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { useHandicap } from "@/hooks/useHandicap";
import { HANDICAP, courseKey, type Course } from "@/lib/config";
import {
  courseHandicap,
  formatHandicap,
  parseHandicap,
  scoreBand,
  teeFaults,
  type TeeSet,
} from "@/lib/handicap";
import { EASE } from "@/lib/motion";

/** Somewhere to say what's still to be filled in: a green with nobody on it yet. */
function Waiting({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl bg-linear-to-b from-(--sky-day-1) to-(--sky-day-2) text-(--chalk)">
      <p className="mx-auto max-w-md px-5 pt-6 pb-2 text-center text-sm font-medium text-balance">
        {children}
      </p>
      <svg viewBox="0 0 400 70" className="block h-20 w-full overflow-visible" aria-hidden>
        {/* Carries on past both sides, for however wide the card is */}
        <path d="M-999 46 H0 C110 26 250 30 400 44 H1399 V71 H-999 Z" fill="var(--turf)" />
        <ellipse cx="200" cy="50" rx="84" ry="11" fill="var(--green)" />
        <ellipse cx="208" cy="50" rx="6" ry="2" fill="var(--hole)" />
        <path d="M208 50 V8" stroke="var(--chalk)" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M209 7 L236 15 L209 24 Z" fill="var(--flag)" />
        <circle cx="170" cy="47" r="4" fill="var(--chalk)" />
      </svg>
    </div>
  );
}

/**
 * What you would have to go round in.
 *
 * Not a scorecard: nothing here records a round. It answers the question you
 * ask on the first tee, which is what a given number would take, and it sits
 * under the weather because the two are the same decision.
 *
 * Everything it needs is typed in and kept in this browser: an index, and the
 * ratings off the card for the tees you play. No service publishes course
 * ratings, so there is nothing to look them up from and nothing is guessed.
 *
 * Playing nine instead of eighteen is picking the other set of tees. Each set
 * carries its own length, so there is no switch to offer on a card that only
 * rates one of them.
 */
export default function HandicapCard({
  course,
  handicap,
}: {
  course: Course;
  handicap: ReturnType<typeof useHandicap>;
}) {
  const key = courseKey(course);
  const tees = handicap.teesFor(key);
  const titleId = useId();
  const indexId = useId();

  // What is in the box while it is being typed into. The stored index stays
  // the truth; this is the keystrokes on their way to becoming one, and it
  // exists because formatting the field on every keystroke ate them — "1"
  // became "1.0", so the "2" after it landed in the decimal and rounded away.
  const [draft, setDraft] = useState<string | null>(null);
  const [editing, setEditing] = useState<TeeSet | null>(null);
  const [adding, setAdding] = useState(false);

  const chosenId = handicap.chosenFor(key);
  const tee = tees.find((candidate) => candidate.id === chosenId) ?? tees[0] ?? null;

  // Numbers saved before they were checked, or off another card entirely. The
  // arithmetic would answer for them without complaint, which is the problem.
  const faults = tee === null ? [] : teeFaults(tee);
  const usable = tee !== null && faults.length === 0;

  const strokes = handicap.index === null || !usable ? null : courseHandicap(handicap.index, tee);

  const band =
    handicap.index === null || tee === null || teeFaults(tee).length > 0
      ? []
      : scoreBand(handicap.index, tee, HANDICAP.bandSpread);

  return (
    <section aria-labelledby={titleId}>
      <Card>
        <CardHeader>
          <CardTitle id={titleId}>What you'd need to shoot</CardTitle>
          <CardDescription>
            {tee && handicap.index !== null && strokes !== null
              ? `Off ${formatHandicap(handicap.index)} from the ${tee.name} tees you ${strokes < 0 ? "give" : "get"} ${Math.abs(strokes)} ${Math.abs(strokes) === 1 ? "shot" : "shots"} over ${tee.holes} holes`
              : `The score that'd match your handicap at ${course.name}`}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-32 space-y-1.5">
              <Label htmlFor={indexId}>Handicap index</Label>
              <Input
                id={indexId}
                inputMode="decimal"
                placeholder="12.4"
                className="tabular"
                value={draft ?? (handicap.index === null ? "" : formatHandicap(handicap.index))}
                onChange={(event) => {
                  const text = event.target.value;
                  setDraft(text);
                  // Anything that reads as a handicap is stored as you type, so
                  // the band keeps up; anything that doesn't yet is left on
                  // screen to be finished rather than thrown away.
                  const parsed = parseHandicap(text);
                  if (parsed !== undefined) handicap.setIndex(parsed);
                }}
                onBlur={() => setDraft(null)}
              />
            </div>

            {tee && (
              <div className="w-52 space-y-1.5">
                <Label htmlFor={`${titleId}-tees`}>Tees</Label>
                <Select value={tee.id} onValueChange={(next) => handicap.choose(key, next)}>
                  <SelectTrigger id={`${titleId}-tees`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {tees.map((candidate) => (
                      <SelectItem key={candidate.id} value={candidate.id}>
                        {candidate.name}, {candidate.holes} holes
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="ml-auto flex gap-1">
              {tee && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditing(tee);
                    setAdding(false);
                  }}
                >
                  <Pencil aria-hidden />
                  Edit
                </Button>
              )}
              {tee && tees.length > 1 && (
                <Button size="sm" variant="ghost" onClick={() => handicap.removeTee(key, tee.id)}>
                  <Trash2 aria-hidden />
                  <span className="sr-only">
                    Remove {tee.name}, {tee.holes} holes
                  </span>
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setAdding(true);
                  setEditing(null);
                }}
              >
                <Plus aria-hidden />
                Tees
              </Button>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {(adding || editing) && (
              <motion.div
                className="overflow-hidden"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.35, ease: EASE }}
              >
                <TeeSetForm
                  key={editing?.id ?? "new"}
                  tee={editing ?? undefined}
                  onSave={(saved) => {
                    handicap.saveTee(key, saved);
                    setAdding(false);
                    setEditing(null);
                  }}
                  onCancel={() => {
                    setAdding(false);
                    setEditing(null);
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {tees.length === 0 && !adding && (
            <Waiting>
              Add the tees you play here: par, course rating and slope, which are all on the card.
              If you play a nine, add it as its own set.
            </Waiting>
          )}

          {tee && faults.length > 0 && !editing && (
            <p className="rounded-lg border border-dashed border-poor p-4 text-center text-sm text-muted-foreground">
              The numbers saved against the {tee.name} tees can't have come off one card — a course
              rating sits within a few strokes of par, and this one doesn't. Edit them and check
              against the card.
            </p>
          )}

          {tee && usable && handicap.index === null && (
            <Waiting>Put your handicap index in and this fills up.</Waiting>
          )}

          {tee && handicap.index !== null && strokes !== null && (
            <>
              <ShotSum tee={tee} strokes={strokes} />
              <ShotChart rows={band} index={handicap.index} />
              <Working tee={tee} index={handicap.index} />
            </>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
