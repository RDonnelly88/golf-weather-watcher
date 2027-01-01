import { expect, test } from "@playwright/test";

import { FOUL, freezeClock, serveWeather } from "./fixtures";

/** The top of the page. The picture itself is for looking at, in the screenshots, and this is what's written round it. */
test.describe("the round", () => {
  test.beforeEach(async ({ page }) => {
    await freezeClock(page);
  });

  test("says the score in words as well as in the sky", async ({ page }) => {
    await serveWeather(page, FOUL);
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /^0 out of 100 at St Andrews/ })).toBeAttached();
  });

  test("has the first hour open, and then whichever's pressed", async ({ page }) => {
    await serveWeather(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /^13:00, / })).toBeVisible();

    await page.getByRole("button", { name: /^14:00 Partly cloudy/ }).click();
    await expect(page.getByRole("heading", { name: "14:00, partly cloudy" })).toBeVisible();
    await expect(page.getByText("Feels like", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: /^13:00, / })).toHaveCount(0);
  });

  test("shows what a factor was scored against", async ({ page }) => {
    await serveWeather(page, FOUL);
    await page.goto("/");

    await page.getByRole("button", { name: /^2 out of 100 for Wind/ }).click();
    await expect(page.getByRole("heading", { name: /^Wind 23/ })).toBeVisible();
    await expect(page.getByText(/^Gusting to 47 mph/)).toBeVisible();
  });

  test("offers a better tee time, and takes it", async ({ page }) => {
    await serveWeather(page);
    await page.goto("/round?course=Somewhere&lat=56&lon=-3&date=2026-10-02&tee=16:00&hours=4");

    // Four hours from four o'clock runs out of light, and from two it doesn't
    await page.getByRole("button", { name: "Tee off at 14:00 instead" }).click();
    await expect(page.locator("#tee-time")).toHaveValue("14:00");
    await expect(page.getByRole("button", { name: /^Tee off at .* instead/ })).toHaveCount(0);
  });

  test("keeps the better tee time up beside the calendar where there's room", async ({ page }) => {
    await page.setViewportSize({ width: 660, height: 900 });
    await serveWeather(page);
    await page.goto("/round?course=Somewhere&lat=56&lon=-3&date=2026-10-02&tee=16:00&hours=4");

    const better = await page.getByRole("button", { name: /^Tee off at .* instead/ }).boundingBox();
    const calendar = await page.getByRole("button", { name: "Add to calendar" }).boundingBox();
    // Any lower and it's on top of the dog
    expect(better?.y).toBeLessThan((calendar?.y ?? 0) + (calendar?.height ?? 0));
  });

  test("never scrolls sideways", async ({ page }) => {
    await serveWeather(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "The fortnight ahead" })).toBeVisible();

    const moved = await page.evaluate(() => {
      window.scrollTo(500, 0);
      return window.scrollX;
    });
    expect(moved).toBe(0);
  });

  test.describe("with things moving", () => {
    test.use({ contextOptions: { reducedMotion: "no-preference" } });

    test("says what each hour's like as it gets to it", async ({ page }) => {
      await serveWeather(page);
      await page.goto("/");

      for (const hour of ["13:00", "14:00"]) {
        await expect(page.getByRole("heading", { name: new RegExp(`^${hour}, `) })).toBeVisible();
        await expect(
          page.getByRole("button", { pressed: true, name: new RegExp(`^${hour} `) }),
        ).toBeVisible();
      }
    });

    test("plays through by itself, and stops when it's told to", async ({ page }) => {
      await serveWeather(page);
      await page.goto("/");

      await page.getByRole("button", { name: "Pause" }).click();
      await page.getByRole("button", { name: "Play the round" }).click();
      // Choosing an hour holds it there
      await page.getByRole("button", { name: /^15:00 Partly cloudy/ }).click();
      await expect(page.getByRole("button", { name: "Play the round" })).toBeVisible();
    });
  });
});
