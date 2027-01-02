import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { FOUL, FREEZING, freezeClock, saveHandicap, serveWeather } from "./fixtures";

/** Every page, light and dark, against the accessibility rules a machine can check. */
const PAGES = ["/", "/round?course=Carnoustie&lat=56.5&lon=-2.7&date=2026-10-02&tee=08:00&hours=3"];

async function problems(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    .analyze();
  return violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${v.help} ${n.target.join(" ")}`));
}

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(colorScheme, () => {
    test.use({ colorScheme });
    test.beforeEach(({ page }) => freezeClock(page));

    for (const path of PAGES) {
      test(`${path} has nothing for a screen reader or a keyboard to trip on`, async ({ page }) => {
        await serveWeather(page);
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
        expect(await problems(page)).toEqual([]);
      });
    }

    test("nor does a bad round with everything opened", async ({ page }) => {
      await serveWeather(page, FOUL);
      await page.goto("/");
      await page.getByRole("button", { name: /^15:00 / }).click();
      await page.getByRole("button", { name: /out of 100 for Wind/ }).click();
      await page.getByRole("button", { name: /14:00 on Tuesday 29 September/ }).click();
      await expect(page.getByRole("heading", { name: /^Wind 23/ })).toBeVisible();
      expect(await problems(page)).toEqual([]);
    });

    test("nor does a freezing one with the workings of its frost open", async ({ page }) => {
      await serveWeather(page, FREEZING);
      await page.goto("/");
      await page.getByRole("button", { name: /^Frost/ }).click();
      await expect(page.getByRole("heading", { name: "Frost -3.0°C at the ground" })).toBeVisible();
      expect(await problems(page)).toEqual([]);
    });

    test("nor do the calendars to choose from", async ({ page }) => {
      await serveWeather(page);
      await page.goto("/");
      await page.getByRole("button", { name: "Add to calendar" }).click();
      const choices = page.getByRole("dialog", { name: "Add to calendar" });
      await expect(choices).toHaveCSS("opacity", "1");
      expect(await problems(page)).toEqual([]);
    });

    test("nor does the course picker, or the scores to shoot", async ({ page }) => {
      await serveWeather(page);
      await saveHandicap(page);
      await page.goto("/");
      await expect(page.getByRole("slider", { name: "Score to try" })).toBeAttached();
      expect(await problems(page)).toEqual([]);

      await page.getByLabel(/^Course,/).click();
      // They fade in one after another, and half faded in is hard for anybody to read
      const last = page.getByRole("option").last();
      await expect(last).toContainText("out of 100");
      await expect(last).toHaveCSS("opacity", "1");
      expect(await problems(page)).toEqual([]);
    });
  });
}
