import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { FOUL, freezeClock, serveWeather } from "./fixtures";

/** Every page, light and dark, against the accessibility rules a machine can check. */
const PAGES = ["/"];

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
      await page.getByRole("button", { name: /^13:00 / }).click();
      await page.getByRole("button", { name: /out of 100 for Wind/ }).click();
      await page.getByRole("button", { name: /14:00 on Tuesday 29 September/ }).click();
      await expect(page.getByRole("heading", { name: /^Wind 23/ })).toBeVisible();
      expect(await problems(page)).toEqual([]);
    });
  });
}
