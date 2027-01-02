<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Golf Weather Watcher

Guidance for AI agents. The human-facing doc is the [README](README.md) — read
that for what the app is and how to run it.

## Before you finish

```bash
npm run check          # typecheck → lint → format → knip → unit tests
```

This must pass. Also run, when relevant:

| Changed         | Run                                                   |
| --------------- | ----------------------------------------------------- |
| Anything visual | `npm run e2e:shots`, then **look at the screenshots** |

Don't claim something works because it compiles. The build passing and the
feature working are different claims — the score cards rendered perfectly with
a hole in the grid where the fifth one should have been.

`typecheck` deliberately runs with `--incremental false`. A stale
`tsconfig.tsbuildinfo` reports success against a tree it last saw an hour ago.

## Non-negotiables

**Derive, never cache.** The score is computed from the forecast on every
render. Do not add a state variable, a field or a stored copy that holds a
score, a total or an average alongside the hours it came from. If two things
can disagree, eventually they will.

**One model, in one file.** `lib/scoring.ts` decides what a score is, and
nothing else does. A component that works out its own weighting, or a second
copy of a curve so a card can explain itself, is how the explanation comes to
describe a number the app no longer produces. The factors carry their own curves
out with them for exactly this reason, and the score carries every step of its
sum.

**The grid and the top of the page agree.** A square is a whole round from that
tee time, through the same `summariseRound` and `scoreRound`.

**Never invent a course rating.** They are typed in off the card because
nothing publishes them, and a plausible default is indistinguishable from a
real one to everybody who reads it afterwards. The same goes for the expected
differential behind a nine-hole score: the governing bodies don't publish it,
so the value in `lib/handicap.ts` is pinned to the one worked example they do,
and the test says so. If that formula is ever changed, change the test with it.

**A rating that can't be right is refused, not rendered.** `teeFaults` in
`lib/handicap.ts` is the one place that decides what a card can plausibly say,
and both the form and the card ask it. The arithmetic answers confidently for
any numbers it is handed — a course rating twenty-four strokes above par
produced "35 shots over 9 holes" and a band to match, and nothing about the
page said it was nonsense. Bounds live in the model beside the formulae they
protect; zod in `useHandicap` checks the shape only.

**A form that keeps its fields in state must be keyed to what it edits.**
`TeeSetForm` reads its props once, into `useState`. Going from editing one set
of tees to adding another leaves the component mounted, so without a `key` the
new form opens holding the old numbers — which is how an eighteen's course
rating came to be saved against a nine.

**A set of tees is one card of one length.** A `TeeSet` carries `holes`, and a
nine is its own entry rather than three extra numbers on an eighteen. That is
what lets a nine-hole course be described without inventing an eighteen for it,
and it is why nothing takes a hole count alongside a tee — the tee already
knows. Data saved before this is migrated on read in `useHandicap`; don't drop
that until nobody's browser could still be holding it. Entries are read one at
a time, because one unreadable set of tees should cost you that set and not
your index and every other course you play.

**Never fabricate weather.** If the model has no answer for a date, say so.
Standing in demo readings when the API returns nothing produces a page that
reads exactly like a real forecast, and there is no way for the reader to tell.

**The two services are called from the server.** Nominatim's terms ask for a
user agent naming the caller, which a browser cannot send, and both responses
are validated with zod in the route handler before anything renders them. A
component fetching a third-party API directly skips both.

**Times are local to the course and carry no offset.** `"2026-09-26T13:00"` is
one o'clock where you are teeing off. Never parse one into a `Date` and format
it back — that silently moves the round into whatever timezone the reader is
sitting in. Compare the strings, or use the helpers in `lib/forecast.ts`.

**A round can run past midnight.** Anything that walks the hours goes through
`roundHours()`, which knows that. Indexing into the API's arrays by hour does
not.

**Whether an hour has been and gone is a question about the clock at the
course.** A morning in Auckland is not over because it is evening in Fife. The
outlook carries the course's UTC offset for exactly this, and `courseTime()`
is the only thing that should answer it.

**An explanation is handed its numbers, never left to work them out.**
`Working` shows where a differential came from, and every figure in it comes
out of `lib/handicap.ts` — `differentialParts` exists so that the two halves of
a nine can be shown without a component deriving them. The halves come out
unrounded because the system rounds once at the end; rounding them first moves
a quarter of all nine-hole differentials by a tenth, so anything displaying
them shows enough decimals to add up.

**Colour and size are never the only carrier.** The heatmap paints a tee time and
says nothing in the cell, so the accessible name spells out the score and how far it might be off. Any new
thing drawn on the `--score-*` ramp owes the same.

## Architecture

One page, `app/page.tsx`, carrying `"use client"` and fetching through TanStack
Query against the route handlers in `app/api/`. `/round` is the same page set to
the round in its link. There is no database, no auth
and no account — the only stored state is the round you last asked about, in
`localStorage`.

**Nothing is fetched until the browser has said what day it is.** Today is a
fact the server doesn't have, and rendering its guess then correcting it is a
hydration mismatch. `useRoundSettings` returns `ready`; guard on it.

**Colours are semantic tokens**, defined once in `app/globals.css` and mapped
into Tailwind under `@theme inline` — `inline` because the values reference
custom properties, and without it flipping `[data-theme]` would change nothing.
Never write `bg-green-600` or `text-red-500`: use `bg-surface`, `text-good`.
Good, fair and poor have tokens of their own because every score in the app is
drawn in one of the three, and the raw Tailwind colours fail contrast on a
white card.

**Motion is `motion/react`**, and every animation must survive
`prefers-reduced-motion`. The `MotionConfig` in `components/providers.tsx`
drops transforms and layout animations, and the block at the end of
`globals.css` neutralises anything animated in CSS — but a fade is neither.
Motion keeps opacity on purpose, so a component whose entrance should be
skipped rather than merely shortened has to ask `useReducedMotion()` and pass
`initial={false}`.

**The picture's as true as the numbers.** `lib/scene.ts` turns an hour's weather
into what's drawn, and a score into where the ball finishes, and it has the
tests. Anything on the hole that looks like weather has to come from the
forecast. Until there is one, the picture's mist and the golfer waits.

**Only the white ball's the score.** The yellow one's whoever's playing, and
where it goes never touches a number on the page.

**The golfer's the one with the opinion.** Don't put a sentence about the round
beside its score.

**The picture's hidden from screen readers**, so whatever it shows is also
written next to it. Its paints are in `app/globals.css`, apart from the page's
own, and only what never stops in it is CSS.

**The golfer's joints turn about their own nought**, which takes
`transformBox: "view-box"` with `originX: 0` and `originY: 0`. Motion ignores a
`transformOrigin` in `style`, and the head comes off.

The screenshot run forces reduced motion. Anything that only exists while it
moves photographs as nothing, and anything that fades in photographs half
arrived — which is how a page of cards came to be recorded at a third of
their opacity.

**An outgoing panel is still in the document.** Anything that animates on its
way out stays clickable while it leaves, and a stale button acts on stale
data. Either keep the control outside what animates, or don't animate the
exit.

## Where things live

|                        |                                                                              |
| ---------------------- | ---------------------------------------------------------------------------- |
| `lib/config.ts`        | Every tunable value. Bands and weights are NOT here — the model owns them    |
| `lib/scoring.ts`       | The scoring model, pure and tested                                           |
| `lib/forecast.ts`      | The shape of a round and of an outlook, and the pure work of summarising one |
| `lib/scene.ts`         | What the weather and the score do to the picture, pure and tested            |
| `lib/signs.ts`         | The picture that stands for a round: its sky, or what's spoiling it          |
| `lib/outlook.ts`       | The fortnight cut into hours and scored, pure and tested                     |
| `lib/certainty.ts`     | How far apart the forecasts are, in points, pure and tested                  |
| `lib/share.ts`         | A round as a link, and which picture goes with it                            |
| `lib/ground.ts`        | How wet the days before have left the course, pure and tested                |
| `lib/frost.ts`         | How frozen the night before has left it, pure and tested                     |
| `lib/calendar.ts`      | A round as an event, for Google's calendar and for everybody else's          |
| `lib/sun.ts`           | How high the sun gets, by the day and the latitude, pure and tested          |
| `lib/moon.ts`          | How full the moon is, pure and tested                                        |
| `lib/sounds.ts`        | Every noise, made rather than recorded. Nothing plays until it's asked for   |
| `lib/open-meteo.ts`    | The weather, from whichever of the two models holds the day                  |
| `lib/places.ts`        | Course search                                                                |
| `lib/comfort.ts`       | The readings that don't score but change what you pack                       |
| `lib/handicap.ts`      | The World Handicap System's arithmetic, pure and tested                      |
| `lib/weather-codes.ts` | WMO codes to a label and a picture                                           |
| `assets/share/`        | What goes behind a shared score. Photographed by `npm run e2e:shots`         |
| `tests/`               | Unit tests over the pure logic in `lib/`                                     |
| `e2e/`                 | Playwright; `screenshots.spec.ts` is the visual record                       |

## When unsure

Flag uncertainty rather than guessing — especially anything touching the
scoring model, which is the one thing in here anybody would notice being wrong.

# What these apps share

They're all kept alike, so this part's the same in each. Change it in one and change it in the rest.

- **`npm run check` has to pass**: types, lint, formatting, dead code and unit tests. CI runs it, and on a pull request it also builds the site and runs the browser tests against the build (`npm run e2e`).
- **Something that compiles can still be wrong.** Look at any change people can see, on a phone-sized screen and in both light and dark.
- **Anything fetched is React Query's.** The client's made in `components/providers.tsx`. Components and hooks never call `fetch`, which the linter checks, and never keep their own loading or failed state for something they asked for.
- **Movement is Motion's**, from `motion/react`: anything that comes, goes, slides or changes. Use the transitions in `lib/motion.ts` before writing another. CSS keeps only what never stops, and small hover and press effects.
- **Everything respects reduced motion.** `MotionConfig` in `components/providers.tsx` does it for Motion. It drops movement and keeps fades, so anything that should be skipped altogether asks `useReducedMotion()`.
- **The React Compiler does the memoising.** Don't add `useMemo`, `useCallback` or `memo` to make something faster. It may read what a handler uses while it's drawing, so anything that might not be there has to say so in its type: `list.at(i)`, not `list[i]`.
- **Links are checked.** `href`s and `router.push` only take pages that exist. Anything built up from parts is typed `Route`, from `next`.
- **Every page is checked for accessibility**, light and dark, in `e2e/accessibility.spec.ts`. Add new pages to its list, and fix what it finds before thinking of turning a rule off.
- **Work out totals, don't store them.** If two things can disagree, sooner or later they will.
- **Nothing secret in the code or in a `NEXT_PUBLIC_` variable.**
- **Security headers are in `next.config.mjs`**, and are the same everywhere.
- **Comments say why**, and describe the code as it stands: no "previously", "was" or "this replaces", and no `NewThing` or `ThingV2`. Put one at the line it's about, not in a doc.
- **Docs don't repeat what the code knows**, like how many tests there are or which version something is. Those are wrong the moment somebody changes them.
- **Say what a thing is, and move on.** Whoever reads the site, a comment or a doc hasn't heard the objection it's answering, so don't answer it there.
- **British English, in plain words.**
- **A bug gets a test that would have caught it**, and tests check what something does, not how. A test that fails gets fixed, not skipped.
- **No leftovers**: commented-out code, `console.log`, or a `TODO` that doesn't say why.
- **Do what was asked.** If something else needs fixing, say so and leave it. If you're not sure, say that too.
- **Nothing in the code, commits or pull requests mentions AI tools.**
- **Committing, pushing or opening a pull request** follows `.claude/skills/pr/SKILL.md`.
