import { expect, test } from "@playwright/test";

import { FOUL, FREEZING, freezeClock, serveWeather } from "./fixtures";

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

  test("shows where each step of the sum came from", async ({ page }) => {
    await serveWeather(page, FREEZING);
    await page.goto("/");

    await page.getByRole("button", { name: /^Temperature penalty/ }).click();
    await expect(page.getByRole("heading", { name: /^Temperature penalty/ })).toBeVisible();
    await expect(page.getByText(/comes off again: 40 − \d+ = \d+$/)).toBeVisible();

    await page.getByRole("button", { name: /^Frost/ }).click();
    await expect(page.getByRole("heading", { name: "Frost -3.0°C at the ground" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /^Temperature penalty/ })).toHaveCount(0);

    await page.getByRole("button", { name: /^Frost/ }).click();
    await expect(page.getByRole("heading", { name: "Frost -3.0°C at the ground" })).toHaveCount(0);
  });

  test("keeps every figure in the sum on the one line", async ({ page }) => {
    await serveWeather(page, FREEZING);
    await page.goto("/");
    const sum = page.getByRole("region", { name: /^What makes it/ }).getByRole("definition");
    await expect(sum).toHaveCount(4);

    for (const width of [360, 660, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const heights = await sum.evaluateAll((all) => all.map((each) => each.clientHeight));
      expect(new Set(heights).size, `at ${width} wide: ${heights.join(", ")}`).toBe(1);
      const spilt = await sum.evaluateAll((all) =>
        all.some((each) => each.scrollWidth > each.clientWidth),
      );
      expect(spilt, `spilling at ${width} wide`).toBe(false);
    }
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
