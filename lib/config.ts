/**
 * Every tunable value lives here. Nothing in the app should inline a default,
 * a limit or a page size — import it, so there is one place to change it.
 *
 * The scoring thresholds are NOT here. They are the model rather than a
 * setting, and they live in `lib/scoring.ts` with the maths that reads them.
 */

export type Course = {
  name: string;
  latitude: number;
  longitude: number;
};

/** Where the app opens if nothing has been chosen before. */
export const DEFAULT_COURSE: Course = {
  name: "St Andrews, Scotland",
  latitude: 56.3398,
  longitude: -2.7967,
};

/**
 * The shortlist offered before anything is typed, and before anybody has
 * saved a course of their own.
 *
 * Search reaches every course in the world; this is only a way past the
 * keyboard for the handful that come up most. It is deliberately a constant
 * rather than a seed for the saved list — seeding would freeze this list at
 * whatever it said the first time somebody opened the app.
 */
export const POPULAR_COURSES: Course[] = [
  DEFAULT_COURSE,
  { name: "Carnoustie, Scotland", latitude: 56.4986, longitude: -2.7108 },
  { name: "Royal Troon, Scotland", latitude: 55.5343, longitude: -4.6494 },
  { name: "Mearns Castle, Scotland", latitude: 55.786, longitude: -4.309 },
  { name: "Pebble Beach, California", latitude: 36.5686, longitude: -121.949 },
  { name: "Augusta National, Georgia", latitude: 33.5031, longitude: -82.0197 },
];

/**
 * One course, identified.
 *
 * Two courses can share a name — there are four Royal Golf Clubs — so the
 * coordinates are part of who a course is. Rounded, because a place searched
 * for twice comes back with the same position to about a metre and not always
 * to the last decimal.
 */
export function courseKey(course: Course): string {
  return `${course.name}@${course.latitude.toFixed(4)},${course.longitude.toFixed(4)}`;
}

export const ROUND = {
  /** Hours a round can be set to. Four is a full eighteen at a decent pace. */
  lengths: [2, 3, 4, 5, 6] as const,
  defaultLength: 4,
  defaultTeeTime: "13:00",
} as const;

export const FORECAST = {
  /** How far ahead Open-Meteo's forecast model runs. */
  maxDaysAhead: 15,
  /**
   * Earlier than this many days back, the forecast endpoint no longer carries
   * the day and the archive takes over. The archive is reanalysis — what the
   * weather actually did, rather than what was expected of it.
   */
  archiveOlderThanDays: 5,
  /** The archive's own reach. */
  archiveFrom: "1940-01-01",
} as const;

/**
 * The fortnight ahead, hour by hour.
 *
 * Every hour anybody would tee off in, which in the far north of the range is
 * more hours than there is daylight for — the ones outside it are drawn as
 * unplayable rather than left out, because where the light runs out is part of
 * what the grid is for.
 */
export const OUTLOOK = {
  days: 14,
  firstHour: 6,
  lastHour: 22,
} as const;

/** When another tee time's worth mentioning. */
export const NUDGE = {
  /** Hours either side of the one that's set. */
  within: 3,
  /** Fewer points than this isn't worth ringing the clubhouse for. */
  atLeast: 8,
} as const;

/** The columns of the grid: 06, 07, … 22. */
export const OUTLOOK_HOURS: number[] = Array.from(
  { length: OUTLOOK.lastHour - OUTLOOK.firstHour + 1 },
  (_, i) => OUTLOOK.firstHour + i,
);

/**
 * The handicap card. The scoring model itself is NOT here — the World Handicap
 * System's arithmetic lives in `lib/handicap.ts` with the maths that reads it.
 */
export const HANDICAP = {
  /** Scores shown either side of playing to your course handicap. */
  bandSpread: 5,
} as const;

export const SEARCH = {
  /** Nominatim asks for no more than one call a second; a pause beats a queue. */
  debounceMs: 500,
  minQueryLength: 2,
  maxResults: 8,
} as const;

/** How sure the forecast is, worked out from a run of slightly different forecasts for the same place. */
export const CERTAINTY = {
  /** Which set of them. It's worldwide, and goes as far ahead as the grid. */
  model: "gfs_seamless",
  /** The share left off each end, so one odd forecast in thirty doesn't decide how sure it looks. */
  tails: 0.1,
  timeoutMs: 8000,
  /** They're run every six hours. */
  cacheSeconds: 60 * 60 * 3,
} as const;

/**
 * How long a forecast stays fresh.
 *
 * Open-Meteo updates hourly, so anything shorter is asking the same question
 * twice. React Query holds the answer for the same period, which is what makes
 * flipping between two tee times free.
 */
export const CACHE_SECONDS = 60 * 15;
