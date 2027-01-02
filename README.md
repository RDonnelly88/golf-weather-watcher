<p align="center">
  <img src="app/icon.svg" width="112" alt="Golf Weather Watcher's icon: a white flag and ball on green" />
</p>

<h1 align="center">Golf Weather Watcher</h1>

<p align="center"><strong>Is it worth getting the clubs out?</strong></p>

<p align="center">
  <a href="https://golf-weather-watcher.vercel.app"><img alt="Try it at golf-weather-watcher.vercel.app" src="https://img.shields.io/badge/try_it-golf--weather--watcher.vercel.app-166b45?style=for-the-badge&logo=vercel&logoColor=white" /></a>
</p>

<p align="center">
  <a href="https://github.com/RDonnelly88/golf-weather-watcher/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/RDonnelly88/golf-weather-watcher/actions/workflows/ci.yml/badge.svg?branch=main" /></a>
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-12352a?logo=nextdotjs&logoColor=white" />
  <img alt="React" src="https://img.shields.io/badge/React-12352a?logo=react&logoColor=61dafb" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-12352a?logo=typescript&logoColor=3178c6" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-12352a?logo=tailwindcss&logoColor=38bdf8" />
  <img alt="Tested with Vitest and Playwright" src="https://img.shields.io/badge/tested_with-Vitest_%26_Playwright-166b45?logo=vitest&logoColor=white" />
  <a href="https://open-meteo.com"><img alt="Weather: Open-Meteo" src="https://img.shields.io/badge/weather-Open--Meteo-2f8f63" /></a>
</p>

<p align="center">
  <a href="https://golf-weather-watcher.vercel.app"><img src="app/opengraph-image.png" width="720" alt="A golfer with an arm in the air, a collie with the ball by the flag, and the round scored 94" /></a>
</p>

---

Pick a course, a date and a tee time, and the weather for exactly those hours is scored out of a
hundred. Then somebody goes and plays it.

- **The hole.** It's drawn in the weather you'd get: the sun as low as it'll be, the clouds there'll
  be, and the flag flying the way the wind's going. A wee golfer, dressed for it, hits one shot, and
  **how close it finishes to the flag is the score**. A good one's on the green, a poor one's in the
  bunker and a terrible one's in the burn. The collie goes after the ball.
- **Hour by hour.** The picture goes through the round an hour at a time, with a card for each: what
  it would score, and everything known about it. Press an hour to stay on it. When it's freezing the
  ground goes white, the burn ices over and the scarf comes out.
- **Have a go.** Pull the golfer back and let go. The further you pull the further it goes, with the
  wind helping or holding it up. Yours is the yellow ball, and the white one's the score.
- **The sum.** Press anything the score's made of to see what it would score at every reading, as a
  hill with a flag in yours. Press a step of the sum to see where it came from.
- **The fortnight ahead.** A round from every tee time, coloured by its score, with a flag in the
  best one. A good one shows its sky, and any other shows what's costing it the most. The smaller a
  square is, the less sure the forecast. Tap one to have it played, and **Tee off then** to make it
  your round.
- **Courses.** Anywhere in the world, forwards to the end of the forecast and back to 1940. The
  picker scores the same round at every course in it, and the ones you play often can be saved.
- **What you'd need to shoot.** Put in your handicap index and the ratings off the card, and it
  works out your course handicap and the score that'd match it. Slide the ball along to see what any
  other would be worth.
- **Share** sends a link that opens the same round, with its score in the picture. The wee calendar
  puts the round in yours, with that link in it, so it always opens the latest forecast.

There's no account. Your round, your saved courses and your handicap stay in your browser. There's
sound too, which is off until you turn it on.

## What it scores

Four things, added up by how much they matter:

|                 |                                                            |
| --------------- | ---------------------------------------------------------- |
| **Rain**        | What falls over the round, and how likely it is            |
| **Temperature** | What it feels like, rather than what it is                 |
| **Wind**        | Average over the round, and more for gusts well above it   |
| **Cloud**       | Average cover, because a round in the sun's a better round |

Then whichever of rain, wind and temperature is worst takes more off, if it's
bad enough. Sunshine doesn't make up for a gale.

What's left is multiplied by how much of the round there's daylight for, and cut
again for thunder, fog, frozen ground and a course that's still wet.

Frost goes by how cold the ground is rather than the air, and ground that froze
overnight stays frozen until it's had the warmth to thaw. In some countries the
ground's only forecast for about a week, so after that it goes by the air.

A wet course counts the rain of the five days before: half of it drains away every
day, and the sun and the wind take some more. Open an hour to see how it'll be
underfoot, and look for the puddles. Frozen and wet don't both count: it's
whichever's worse.

The curves, weights and thresholds live in `lib/scoring.ts`, which is pure and
has the tests. Nothing else in the app decides what a score is, and the grid
scores a round the same way the top of the page does.

## Handicaps

The World Handicap System:

    Course Handicap  = Index × (Slope ÷ 113) + (Course Rating − Par)
    Differential     = (Score − Course Rating) × 113 ÷ Slope

A course is rated over nine holes separately from eighteen, so a nine is its own set of tees with
its own three numbers. Playing nine is picking that card.

A nine-hole score is made up to eighteen by adding the differential a player of your index is
expected to return over the nine you didn't play. The governing bodies don't publish that expected
value, so the figure used here matches the one worked example they do publish.

The card shows this working with your own numbers in it, including which half of a nine-hole
differential you played and which half was assumed for you.

Course ratings are typed in off the card, once for each set of tees, because no free service
publishes them. The Playing Conditions Calculation is taken as nought, since it's worked out from
the day's scores afterwards. Working out a new index needs your last twenty scores, so it doesn't.

## Where the weather comes from

[Open-Meteo](https://open-meteo.com), which needs no key and no account:

- the **forecast**, for the days ahead and the last few behind
- the **archive**, which is what the weather actually did, for anything older
- the **ensemble**, which is the same days forecast over and over from slightly different weather.
  Each one's scored, and the further apart the scores are, the less sure the fortnight is.

The page says whether the weather was forecast or recorded. Course search is
[Nominatim](https://nominatim.openstreetmap.org), OpenStreetMap's geocoder. Both are asked from the
routes in `app/api/`, which check every answer before the page sees it and give Nominatim the user
agent its terms ask for.

## Running it

```bash
npm install
npm run dev
```

There's nothing to set up: no keys and no database.

```bash
npm run check       # types, lint, formatting, dead code, unit tests
npm run e2e         # browser tests, on a desktop and a phone
npm run e2e:shots   # screenshots of every page, into e2e/screenshots/
```

The screenshots use made-up weather from `e2e/`, so two runs can be compared.

## Layout

|                                      |                                                           |
| ------------------------------------ | --------------------------------------------------------- |
| `app/`, `components/`, `hooks/`      | The site, and the routes it asks for weather and courses  |
| `lib/scoring.ts`                     | What a score is                                           |
| `lib/scene.ts`, `components/scene/`  | What the weather does to the hole, and the drawing of it  |
| `lib/outlook.ts`, `lib/certainty.ts` | The fortnight ahead, and how sure it is                   |
| `lib/handicap.ts`                    | The handicap sums                                         |
| `lib/open-meteo.ts`, `lib/places.ts` | Fetching the weather, and finding a course                |
| `lib/config.ts`                      | The numbers worth changing, and the courses to start with |
| `lib/queries.ts`                     | Everything the site asks for, through React Query         |
| `lib/motion.ts`                      | How things move, with Motion                              |

## Deploying

Vercel deploys `main`, with no environment variables.

## Credit

Weather from [Open-Meteo](https://open-meteo.com), under [CC BY
4.0](https://creativecommons.org/licenses/by/4.0/). Course search from
[Nominatim](https://nominatim.openstreetmap.org), © OpenStreetMap contributors.
