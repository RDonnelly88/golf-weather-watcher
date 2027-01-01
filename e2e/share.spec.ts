import { expect, test } from "@playwright/test";

import { freezeClock, serveWeather } from "./fixtures";

const LINK = "/round?course=Carnoustie&lat=56.4986&lon=-2.7108&date=2026-10-02&tee=08:00&hours=3";

test.describe("a shared round", () => {
  test.beforeEach(async ({ page }) => {
    await freezeClock(page);
    await serveWeather(page);
  });

  test("copies a link that opens the same round", async ({ page, context }, info) => {
    test.skip(info.project.name !== "desktop", "a phone has its own list of who to send it to");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    // Some browsers on a computer have a list of their own, and this is for the ones that don't
    await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined }));
    await page.goto(LINK);
    await page.getByRole("button", { name: "Share" }).click();
    await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();

    await page.goto(await page.evaluate(() => navigator.clipboard.readText()));
    await expect(page.getByRole("button", { name: "Course, Carnoustie" })).toBeVisible();
    await expect(page.getByLabel("Date")).toContainText("Fri 2 Oct 2026");
    await expect(page.locator("#tee-time")).toHaveValue("08:00");
  });

  test("stops being the one in the link once it's changed", async ({ page }) => {
    await page.goto(LINK);
    await page.getByRole("button", { name: /11:00 on Thursday 1 October/ }).click();
    await page.getByRole("button", { name: "Tee off then" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("#tee-time")).toHaveValue("11:00");
  });

  test("has a picture of its own", async ({ page, request }) => {
    await page.goto(LINK);
    await expect(page).toHaveTitle("Carnoustie, Fri 2 Oct, 08:00 to 11:00");
    const picture = page.locator('meta[property="og:image"]');
    await expect(picture).toHaveAttribute("content", /\/round\/picture\?course=Carnoustie&/);

    // With no weather to be had, or nothing that makes sense, it's the usual one
    const answer = await request.get("/round/picture?course=nonsense");
    expect(answer.ok()).toBe(true);
    expect(answer.headers()["content-type"]).toBe("image/png");
  });

  test("opens on your own round when the link's been mangled", async ({ page }) => {
    await page.goto("/round?course=Carnoustie&lat=900");
    await expect(page.getByRole("heading", { name: /out of 100 at St Andrews/ })).toBeAttached();
  });
});
