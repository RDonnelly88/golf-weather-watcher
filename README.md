<p align="center">
  <img src="app/icon.svg" width="112" alt="Golf Weather Watcher's icon: a white flag and ball on green" />
</p>

<h1 align="center">Golf Weather Watcher</h1>

<p align="center"><strong>Is it worth getting the clubs out?</strong></p>

<p align="center">
  <a href="https://golf-weather-watcher.vercel.app"><img alt="Try it at golf-weather-watcher.vercel.app" src="https://img.shields.io/badge/try_it-golf--weather--watcher.vercel.app-166b45?style=for-the-badge&logo=vercel&logoColor=white" /></a>
</p>

<p align="center">
  <a href="https://github.com/RDonnelly88/golf-weather-watcher/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/RDonnelly88/golf-weather-watcher/actions/workflows/ci.yml/badge.svg?branch=master" /></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-12352a?logo=nextdotjs&logoColor=white" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-12352a?logo=react&logoColor=61dafb" />
  <img alt="TypeScript 7" src="https://img.shields.io/badge/TypeScript-7-12352a?logo=typescript&logoColor=3178c6" />
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS-4-12352a?logo=tailwindcss&logoColor=38bdf8" />
  <img alt="Node 24" src="https://img.shields.io/badge/Node-24-12352a?logo=nodedotjs&logoColor=5fa04e" />
  <img alt="Tested with Vitest and Playwright" src="https://img.shields.io/badge/tested_with-Vitest_%26_Playwright-166b45?logo=vitest&logoColor=white" />
  <a href="https://open-meteo.com"><img alt="Weather: Open-Meteo" src="https://img.shields.io/badge/weather-Open--Meteo-2f8f63" /></a>
</p>

---

Pick a course, a date and a tee time, and the weather for exactly those hours is
scored out of a hundred.

Then somebody goes and plays it. The top of the page is the hole, drawn in the
weather you'd get: the sun as low as it'll be, as much cloud as there'll be, and
the flag flying the way the wind's going. A wee golfer, dressed for it, hits one
shot, and **how close it finishes to the flag is the score**. From 75 it's on the
green. Under 50 it's in the bunker, and under 25 it's in the burn. Then the
picture goes through the round an hour at a time, and pressing an hour shows
everything known about it.

It works anywhere in the world, forwards to the end of the forecast and back to 1940. Under the picture are the five things the score's made of and the sum they
go into, and pressing one shows the bands it was scored against.

Then there's the fortnight ahead at the same course: every hour from six in the
morning to ten at night, coloured by its score, with a flag in the best one and
the round you've set outlined. So "when should I book?" is a shape you can look
at. Point at an hour for its weather, tap it to have it played, and press **Tee
off then** to make it your round.

An hour scores kinder than a whole round in the same weather, because less rain
falls in one. The grid's for finding the day, and the score at the top is the
round you'd play.

Courses you play often can be saved. They live in your browser, and they sit at
the top of the picker.

Underneath is what you'd need to shoot. Put your handicap index in and the
ratings off the card for the tees you play, and it works out your course
handicap and lays out the scores either side of playing to it, with the
differential each one would return. It doesn't record a round — it answers the
question you ask on the first tee.

## What it scores

Five things, four of which are weighted against each other and one of which
multiplies the rest.

|                 |                                                                |
| --------------- | -------------------------------------------------------------- |
| **Rain**        | What falls over the round, or the risk of it when nothing does |
| **Temperature** | Average over the round; fifteen to twenty is the top band      |
| **Wind**        | Average over the round, with a penalty for gusts well above it |
| **Cloud**       | Average cover, because a round in the sun is a better round    |
| **Daylight**    | How much of the round is played in light. Nought in the dark   |

The exact weights, bands and thresholds live in `lib/scoring.ts`, which is pure
and has the tests. Nothing else in the app decides what a score is — the
outlook runs the same five factors over every hour of it.

## Handicaps

The World Handicap System:

    Course Handicap  = Index × (Slope ÷ 113) + (Course Rating − Par)
    Differential     = (Score − Course Rating) × 113 ÷ Slope

A course is rated over nine holes separately from eighteen, so a nine is added
as its own set of tees with its own three numbers rather than as half of an
eighteen. Playing nine is picking that card, and a course with nine holes and
nothing else is described the same way as any other.

A nine-hole score is made up to eighteen by adding the differential a player of
your index is expected to return over the nine you didn't play. The governing
bodies don't publish that expected value; the figure used here matches the one
worked example they do publish.

The card shows this working with your own index and the ratings off your card
substituted into it, including which half of a nine-hole differential you
played and which half was assumed for you.

Course ratings have to be typed in, once per set of tees, because no free
service publishes them. Nothing is pre-filled — a rating invented for the sake
of having one looks exactly like a real one.

Two things it deliberately doesn't do. It takes the Playing Conditions
Calculation as nought, since that's worked out from the day's scores afterwards
— which on this app of all apps is worth knowing, because a rough day is
exactly when it moves. And it won't tell you your new index, which needs your
last twenty scores.

## Where the weather comes from

[Open-Meteo](https://open-meteo.com), which needs no key and no account. Two of
its models answer, depending on the date:

- the **forecast** model for the days ahead and the last few behind
- the **archive** — reanalysis, what the weather actually did — for anything
  older

The page says which one answered, because they are different claims. Course
search is [Nominatim](https://nominatim.openstreetmap.org), OpenStreetMap's
geocoder. Both are called from route handlers under `app/api/` rather than from
the browser, so the responses are validated once and Nominatim gets the user
agent its terms ask for.

## Running it

```bash
npm install
npm run dev
```

Then open http://localhost:3000. There is nothing to configure — no keys, no
database, no accounts.

## The checks

```bash
npm run check      # typecheck → lint → format → knip → unit tests
npm run e2e:shots  # writes the screenshots, then look at them
```

The screenshots are served from fixtures rather than the live weather, so two
runs are comparable. They land in `e2e/screenshots/`.

## Built with

Next.js on the App Router, React, Tailwind, shadcn/ui on Radix, TanStack Query,
lucide icons and Motion. The hole,
the golfer and the dog are drawn in `components/scene/`, and `lib/scene.ts`
decides what the weather does to them. Deployed on Vercel.
