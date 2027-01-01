import fs from "node:fs";

import { expect, test, type Page } from "@playwright/test";

import type { HourlyReading } from "@/lib/forecast";
import { toneFor } from "@/lib/scoring";

import {
  FINE,
  FOUL,
  FREEZING,
  RECORDED,
  freezeClock,
  saveCourses,
  saveHandicap,
  serveFailure,
  serveWeather,
} from "./fixtures";

/**
 * The visual record. Not assertions — a folder of screenshots to look at.
 *
 * `npm run e2e:shots` writes every state of the page at the running project's
 * viewport, in both themes. Reviewing a design change means opening these,
 * which is the only way to catch something that is technically rendering and
 * visually wrong.
 */

const dir = (project: string) => `e2e/screenshots/${project}`;

async function shot(page: Page, project: string, name: string) {
  fs.mkdirSync(dir(project), { recursive: true });
  // The weather fades from one hour to the next however little movement's been asked for, so let it finish
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
        .map((animation) => animation.finished),
    ),
  );

  /*
   * Clipped to the width of the page rather than left to `fullPage` alone.
   * A horizontally scrolling panel — the heatmap — leaves layout overflow that
   * `documentElement.scrollWidth` counts even though the document itself does
   * not scroll, and a full-page shot sized from that number is the page with a
   * fat empty margin down one side.
   */
  const page_size = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    height: document.documentElement.scrollHeight,
  }));

  await page.screenshot({
    path: `${dir(project)}/${name}.png`,
    fullPage: true,
    clip: { x: 0, y: 0, ...page_size },
  });
}

/** Flip the theme the same way the toggle does, without needing it on screen. */
async function setTheme(page: Page, theme: "light" | "dark") {
  await freezeClock(page);
  await page.emulateMedia({ colorScheme: theme });
  await page.addInitScript((choice) => {
    localStorage.setItem("golf-weather-theme", choice);
  }, theme);
}

/**
 * Waits for the page to have something on it.
 *
 * A fixed pause is not enough: the suite starts a cold dev server, so the first
 * visit compiles the route on demand and a screenshot taken during that is a
 * picture of an empty page — which passes, because nothing here asserts.
 */
async function settled(page: Page) {
  await page.getByRole("heading", { name: "Hour by hour" }).waitFor({ timeout: 60_000 });
  await page.waitForLoadState("networkidle").catch(() => {});
}

for (const theme of ["light", "dark"] as const) {
  test(`the round, forecast — ${theme}`, async ({ page }, info) => {
    await setTheme(page, theme);
    await serveWeather(page, FINE);
    await page.goto("/");
    await settled(page);
    await shot(page, info.project.name, `01-fine-${theme}`);
  });

  test(`the round, foul — ${theme}`, async ({ page }, info) => {
    await setTheme(page, theme);
    await serveWeather(page, FOUL);
    await page.goto("/");
    await settled(page);
    await shot(page, info.project.name, `02-foul-${theme}`);
  });

  test(`the round, freezing — ${theme}`, async ({ page }, info) => {
    await setTheme(page, theme);
    await serveWeather(page, FREEZING);
    await page.goto("/");
    await settled(page);
    await shot(page, info.project.name, `02-freezing-${theme}`);
  });

  test(`an hour, opened — ${theme}`, async ({ page }, info) => {
    await setTheme(page, theme);
    await serveWeather(page, FINE);
    await page.goto("/");
    await settled(page);
    // Anchored, so it can't also match a heatmap cell at three o'clock.
    await page.getByRole("button", { name: /^15:00 / }).click();
    await page.getByRole("button", { name: /out of 100 for Wind/ }).click();
    await shot(page, info.project.name, `03-opened-${theme}`);
  });

  test(`the course picker — ${theme}`, async ({ page }, info) => {
    await setTheme(page, theme);
    await serveWeather(page, FINE);
    await page.goto("/");
    await settled(page);
    await page.getByLabel(/^Course,/).click();
    await shot(page, info.project.name, `04-courses-${theme}`);
  });

  test(`saved courses — ${theme}`, async ({ page }, info) => {
    await setTheme(page, theme);
    await serveWeather(page, FINE);
    await saveCourses(page, [
      { name: "Machrihanish Dunes", latitude: 55.4325, longitude: -5.7167 },
      { name: "Prestwick, Scotland", latitude: 55.4956, longitude: -4.6136 },
    ]);
    await page.goto("/");
    await settled(page);
    await page.getByLabel(/^Course,/).click();
    await shot(page, info.project.name, `04b-saved-${theme}`);
  });

  test(`the date picker — ${theme}`, async ({ page }, info) => {
    await setTheme(page, theme);
    await serveWeather(page, FINE);
    await page.goto("/");
    await settled(page);
    await page.getByLabel("Date").click();
    await shot(page, info.project.name, `05-dates-${theme}`);
  });

  test(`what happened, from the archive — ${theme}`, async ({ page }, info) => {
    await setTheme(page, theme);
    await serveWeather(page, RECORDED);
    await page.goto("/");
    await settled(page);
    await shot(page, info.project.name, `06-recorded-${theme}`);
  });

  test(`the fortnight ahead — ${theme}`, async ({ page }, info) => {
    await setTheme(page, theme);
    await serveWeather(page, FINE);
    await page.goto("/");
    await settled(page);
    await page.getByRole("heading", { name: "The fortnight ahead" }).scrollIntoViewIfNeeded();
    await shot(page, info.project.name, `08-outlook-${theme}`);
  });

  test(`an hour in the fortnight, picked out — ${theme}`, async ({ page }, info) => {
    await setTheme(page, theme);
    await serveWeather(page, FINE);
    await page.goto("/");
    await settled(page);
    const week = page.getByRole("region", { name: "The fortnight ahead" });
    await page.getByRole("heading", { name: "The fortnight ahead" }).scrollIntoViewIfNeeded();
    await week.getByRole("button", { name: /14:00 on Tuesday 29 September/ }).click();
    await shot(page, info.project.name, `09-outlook-open-${theme}`);
  });

  test(`what you'd need to shoot — ${theme}`, async ({ page }, info) => {
    await setTheme(page, theme);
    await serveWeather(page, FINE);
    await saveHandicap(page);
    await page.goto("/");
    await settled(page);
    await page.getByRole("heading", { name: "What you'd need to shoot" }).scrollIntoViewIfNeeded();
    await shot(page, info.project.name, `10-handicap-${theme}`);
  });

  test(`what you'd need over nine — ${theme}`, async ({ page }, info) => {
    await setTheme(page, theme);
    await serveWeather(page, FINE);
    await saveHandicap(page);
    await page.goto("/");
    await settled(page);
    const card = page.getByRole("region", { name: "What you'd need to shoot" });
    await page.getByRole("heading", { name: "What you'd need to shoot" }).scrollIntoViewIfNeeded();
    await card.getByLabel("Tees").click();
    await page.getByRole("option", { name: "White, 9 holes" }).click();
    await shot(page, info.project.name, `10b-handicap-nine-${theme}`);
  });

  test(`the working, over eighteen — ${theme}`, async ({ page }, info) => {
    await setTheme(page, theme);
    await serveWeather(page, FINE);
    await saveHandicap(page);
    await page.goto("/");
    await settled(page);
    const card = page.getByRole("region", { name: "What you'd need to shoot" });
    await page.getByRole("heading", { name: "What you'd need to shoot" }).scrollIntoViewIfNeeded();
    await card.getByRole("button", { name: "How this is worked out" }).click();
    await settled(page);
    await shot(page, info.project.name, `10e-handicap-working-eighteen-${theme}`);
  });

  test(`the working, over nine — ${theme}`, async ({ page }, info) => {
    await setTheme(page, theme);
    await serveWeather(page, FINE);
    await saveHandicap(page);
    await page.goto("/");
    await settled(page);
    const card = page.getByRole("region", { name: "What you'd need to shoot" });
    await page.getByRole("heading", { name: "What you'd need to shoot" }).scrollIntoViewIfNeeded();
    await card.getByLabel("Tees").click();
    await page.getByRole("option", { name: "White, 9 holes" }).click();
    await card.getByRole("button", { name: "How this is worked out" }).click();
    await settled(page);
    await shot(page, info.project.name, `10f-handicap-working-nine-${theme}`);
  });

  test(`the tees off the card — ${theme}`, async ({ page }, info) => {
    await setTheme(page, theme);
    await serveWeather(page, FINE);
    await saveHandicap(page);
    await page.goto("/");
    await settled(page);
    await page.getByRole("heading", { name: "What you'd need to shoot" }).scrollIntoViewIfNeeded();
    await page.getByRole("button", { name: "Edit" }).click();
    await shot(page, info.project.name, `10c-handicap-tees-${theme}`);
  });

  test(`a rating that can't be right — ${theme}`, async ({ page }, info) => {
    await setTheme(page, theme);
    await serveWeather(page, FINE);
    await saveHandicap(page);
    await page.goto("/");
    await settled(page);
    const card = page.getByRole("region", { name: "What you'd need to shoot" });
    await page.getByRole("heading", { name: "What you'd need to shoot" }).scrollIntoViewIfNeeded();
    await card.getByRole("button", { name: "Tees", exact: true }).click();
    await page.getByRole("radio", { name: "9 holes" }).click();
    await page.getByRole("textbox", { name: "Tees" }).fill("Yellow F9");
    await page.getByLabel("Par", { exact: true }).fill("36");
    await page.getByLabel("Course rating", { exact: true }).fill("59.8");
    await page.getByLabel("Slope rating", { exact: true }).fill("127");
    await page.getByRole("button", { name: "Add these tees" }).click();
    await shot(page, info.project.name, `10d-handicap-refused-${theme}`);
  });

  test(`no handicap yet — ${theme}`, async ({ page }, info) => {
    await setTheme(page, theme);
    await serveWeather(page, FINE);
    await page.goto("/");
    await settled(page);
    await page.getByRole("heading", { name: "What you'd need to shoot" }).scrollIntoViewIfNeeded();
    await shot(page, info.project.name, `11-handicap-empty-${theme}`);
  });

  test(`nothing to score — ${theme}`, async ({ page }, info) => {
    await setTheme(page, theme);
    await serveFailure(page, "That date is beyond what the forecast covers.");
    await page.goto("/");
    await page.getByRole("heading", { name: "No score for that round" }).waitFor({
      timeout: 60_000,
    });
    await shot(page, info.project.name, `07-no-score-${theme}`);
  });
}

/**
 * What goes behind the score when a round's shared: the same hole, without the writing.
 *
 * These are part of the app rather than a record of it. `lib/share.ts` picks between them by the sky and how good the
 * score is, so each has to have the golfer taking it that way.
 */
const BACKDROPS: Record<string, Partial<HourlyReading>> = {
  "fine-good": {},
  "fine-fair": { windSpeed: 17, windGust: 28, feelsLike: 9 },
  "fine-poor": { windSpeed: 30, windGust: 46, feelsLike: 9 },
  "grey-good": { cloudCover: 95, code: 3 },
  "grey-fair": { cloudCover: 95, code: 3, windSpeed: 15, windGust: 22, feelsLike: 8 },
  "grey-poor": { cloudCover: 100, code: 3, windSpeed: 28, windGust: 40, feelsLike: 6 },
  "wet-good": { cloudCover: 80, code: 51, rainChance: 40 },
  "wet-fair": { cloudCover: 90, code: 61, rainfall: 0.4, rainChance: 60, windSpeed: 9 },
  "wet-poor": { cloudCover: 100, code: 63, rainfall: 2, rainChance: 90, windSpeed: 20 },
  "dark-poor": {},
};

test.describe("behind a shared round", () => {
  test.use({ viewport: { width: 1200, height: 630 } });

  for (const [name, weather] of Object.entries(BACKDROPS)) {
    test(name, async ({ page }, info) => {
      test.skip(info.project.name !== "desktop", "there's only one size of them");
      await setTheme(page, "light");
      await serveWeather(page, {
        ...FINE,
        sunset: name.startsWith("dark") ? "2026-09-26T11:30" : FINE.sunset,
        hours: FINE.hours.map((hour) => ({ ...hour, ...weather })),
      });
      await page.goto("/");
      await settled(page);

      const score = await page.getByRole("heading", { name: /out of 100 at/ }).textContent();
      expect(name).toContain(toneFor(Number.parseInt(score ?? "", 10)));

      await page.addStyleTag({
        content: `section[aria-label="Your round"] { height: 630px }
          section[aria-label="Your round"] > * { visibility: hidden }
          section[aria-label="Your round"] > :first-child > svg { visibility: visible }`,
      });
      // The weather's still coming in
      await page.waitForTimeout(1500);
      const picture = await page.screenshot({
        path: `assets/share/${name}.jpg`,
        type: "jpeg",
        quality: 80,
      });
      // A blank one comes out smaller than this
      expect(picture.byteLength).toBeGreaterThan(20_000);
    });
  }
});
