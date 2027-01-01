"use client";

/*
 * A combobox has no native tag to prefer over the role: <select> can't hold a free-text query and <datalist> can
 * neither be styled nor read from. This is the pattern the ARIA practices guide describes.
 */

import { ChevronDown, LoaderCircle, Search } from "lucide-react";
import { motion } from "motion/react";
import { useId, useRef, useState } from "react";

import CourseRow from "@/components/round/CourseRow";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { RoundSettings } from "@/hooks/useRoundSettings";
import { POPULAR_COURSES, SEARCH, courseKey, type Course } from "@/lib/config";
import { useCourseScores, usePlaceSearch } from "@/lib/queries";
import { whenOf } from "@/lib/share";

type Option = {
  key: string;
  course: Course;
  name: string;
  detail: string;
};

/** A course from a list, which has where it is on the end of its name. */
function listed(course: Course): Option {
  const [name = course.name, ...rest] = course.name.split(", ");
  return { key: courseKey(course), course, name, detail: rest.join(", ") };
}

/**
 * Where you're playing, and how your round would go at each of the places you could.
 *
 * A combobox, so the options are one stop in the tab order, the arrow keys move between them and the input says what
 * it controls, and the whole thing can be worked without a mouse or read out.
 *
 * Saved courses come first and then the popular ones you haven't saved.
 */
export default function CourseField({
  id,
  settings,
  saved,
  onChange,
}: {
  id: string;
  settings: RoundSettings;
  /** The courses this browser has kept. */
  saved: Course[];
  onChange: (course: Course) => void;
}) {
  const { course } = settings;
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [highlighted, setHighlighted] = useState(0);
  const listId = useId();
  const searchRef = useRef<HTMLInputElement>(null);

  const search = usePlaceSearch(term);
  const searching = search.isFetching || search.pending;
  const asking = term.trim().length >= SEARCH.minQueryLength;

  const kept = new Set(saved.map(courseKey));
  const found = (search.data ?? []).map(
    ({ id: key, name, detail, kind, latitude, longitude }): Option => ({
      key,
      course: { name, latitude, longitude },
      name,
      // A search for a course finds the town as well, and often by the same name
      detail: kind === "town" ? `${detail} · town` : detail,
    }),
  );
  const groups = (
    asking
      ? [{ label: "Found", options: found }]
      : [
          { label: "Your courses", options: saved.map(listed) },
          {
            label: "Popular",
            options: POPULAR_COURSES.filter((each) => !kept.has(courseKey(each))).map(listed),
          },
        ]
  ).filter((group) => group.options.length > 0);

  // In the order the arrow keys go
  const options = groups.flatMap((group) => group.options);
  const scores = useCourseScores(
    options.map((option) => option.course),
    settings,
    open,
  );
  const known = scores.flatMap((score) => (score ? [score.overall] : []));
  const top = Math.max(...known);
  // When they're all alike there's nothing to point out
  const differ = known.some((score) => score < top);

  const idOf = (option: Option) => `${listId}-${option.key}`;
  const current = options.at(highlighted);

  function choose(option: Option) {
    onChange(option.course);
    setOpen(false);
    setTerm("");
    setHighlighted(0);
  }

  function moveTo(place: number) {
    setHighlighted(place);
    const option = options.at(place);
    if (option) document.getElementById(idOf(option))?.scrollIntoView({ block: "nearest" });
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (!current) return;
    if (event.key === "ArrowDown") moveTo((highlighted + 1) % options.length);
    else if (event.key === "ArrowUp") moveTo((highlighted - 1 + options.length) % options.length);
    else if (event.key === "Enter") choose(current);
    else return;
    event.preventDefault();
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setTerm("");
        setHighlighted(0);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          id={id}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={`Course, ${course.name}`}
          className="group focus-ring flex min-w-0 items-center gap-2 rounded-xl px-2 py-1 text-left transition-colors hover:bg-(--glass)"
        >
          <span className="truncate text-2xl leading-tight display md:text-4xl">{course.name}</span>
          <ChevronDown
            className="h-5 w-5 shrink-0 transition-transform group-data-[state=open]:rotate-180"
            aria-hidden
          />
        </button>
      </PopoverTrigger>

      <PopoverContent
        aria-label="Where you're playing"
        align="center"
        sideOffset={8}
        collisionPadding={12}
        className="w-[min(27rem,calc(100vw-1.5rem))] overflow-hidden rounded-3xl p-0 shadow-2xl"
        // Radix focuses the panel itself, which leaves you a press away from the only thing in it worth doing
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          searchRef.current?.focus();
        }}
      >
        <div className="p-3 pb-2">
          <div className="relative">
            {searching && asking ? (
              <LoaderCircle
                className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 animate-spin text-accent"
                aria-hidden
              />
            ) : (
              <Search
                className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
            )}
            <Input
              ref={searchRef}
              role="combobox"
              aria-expanded={open}
              value={term}
              onChange={(event) => {
                setTerm(event.target.value);
                setHighlighted(0);
              }}
              onKeyDown={onKeyDown}
              placeholder="Find a course or a town"
              aria-label="Find a course or a town"
              aria-controls={listId}
              aria-activedescendant={current && idOf(current)}
              className="h-12 rounded-2xl border-0 bg-surface-2 pl-12 text-base font-medium"
            />
          </div>
          {settings.date && (
            <p className="px-2 pt-2 text-xs text-muted-foreground">Scored for {whenOf(settings)}</p>
          )}
        </div>

        {/* The input says which option's current rather than any being focused, which keeps the caret in the search */}
        <motion.div
          layoutScroll
          id={listId}
          role="listbox"
          aria-label="Courses"
          className="isolate max-h-[min(25rem,50dvh)] overflow-y-auto overscroll-contain px-2 pb-2"
        >
          {groups.map((group) => (
            <div key={group.label} role="group" aria-label={group.label}>
              <p className="eyebrow px-2 pt-2 pb-1" aria-hidden>
                {group.label}
              </p>
              {group.options.map((option) => {
                const place = options.indexOf(option);
                return (
                  <CourseRow
                    key={option.key}
                    id={idOf(option)}
                    name={option.name}
                    detail={option.detail}
                    saved={kept.has(courseKey(option.course))}
                    score={scores.at(place)}
                    best={differ && scores.at(place)?.overall === top}
                    highlighted={place === highlighted}
                    listId={listId}
                    place={place}
                    onChoose={() => choose(option)}
                    onPoint={() => setHighlighted(place)}
                  />
                );
              })}
            </div>
          ))}

          {options.length === 0 && (
            <p className="px-3 py-10 text-center text-sm text-muted-foreground">
              {searching
                ? "Looking…"
                : (search.error?.message ?? `Nothing found for “${term.trim()}”`)}
            </p>
          )}
        </motion.div>
      </PopoverContent>
    </Popover>
  );
}
