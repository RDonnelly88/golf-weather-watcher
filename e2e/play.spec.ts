import { expect, test, type Page } from "@playwright/test";

import { PERFECT, RECORDED, freezeClock, serveWeather } from "./fixtures";

/** Having a go at it yourself, and what comes with it. */

/** Takes hold of the golfer, pulls back this many pixels and lets go. */
async function pull(page: Page, by: number) {
  const golfer = page.getByRole("button", { name: "Hit one yourself" });
  const box = await golfer.boundingBox();
  if (!box) throw new Error("There's nobody to get hold of");
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - by / 2, y);
  await page.mouse.move(x - by, y);
  await page.mouse.up();
}

test.beforeEach(({ page }) => freezeClock(page));

test("goes further the further the golfer's pulled back", async ({ page }) => {
  await serveWeather(page, PERFECT);
  await page.goto("/");

  await pull(page, 14);
  await expect(page.getByText(/^In the burn, \d+ yards from the flag$/)).toBeAttached();
  await pull(page, 55);
  await expect(page.getByText(/^On the fairway, \d+ yards from the flag$/)).toBeAttached();
  await pull(page, 105);
  await expect(page.getByText("Lost it, over the back")).toBeAttached();
  // It's only for fun, and the score's the weather's
  await expect(page.getByRole("heading", { name: /^100 out of 100/ })).toBeAttached();
});

test("doesn't hit one when it's put back where it was", async ({ page }) => {
  await serveWeather(page);
  await page.goto("/");

  const golfer = page.getByRole("button", { name: "Hit one yourself" });
  const box = await golfer.boundingBox();
  if (!box) throw new Error("There's nobody to get hold of");
  await page.mouse.move(box.x + 60, box.y + 60);
  await page.mouse.down();
  await page.mouse.move(box.x + 10, box.y + 60);
  await page.mouse.move(box.x + 60, box.y + 60);
  await page.mouse.up();
  await expect(page.getByText(/from the flag|Lost it/)).toHaveCount(0);
});

test("can be played without a mouse", async ({ page }) => {
  await serveWeather(page);
  await page.goto("/");

  await page.getByRole("button", { name: "Hit one yourself" }).press("Enter");
  await expect(page.getByRole("status")).toHaveText(/from the flag|Lost it|In the hole/);
});

test("keeps quiet until it's asked not to, and remembers", async ({ page }) => {
  await page.addInitScript(() => {
    const Real = window.AudioContext;
    window.AudioContext = class extends Real {
      constructor() {
        super();
        document.documentElement.dataset.sound = "made";
      }
    };
  });
  await serveWeather(page);
  await page.goto("/");

  const sound = page.getByRole("button", { name: "Sound" });
  await page.getByRole("button", { name: "Hit one yourself" }).press("Enter");
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("html")).not.toHaveAttribute("data-sound");

  await sound.click();
  await expect(page.locator("html")).toHaveAttribute("data-sound", "made");
  await page.reload();
  await expect(sound).toHaveAttribute("aria-pressed", "true");
});

test("puts a round that's still to come in a calendar", async ({ page }) => {
  await serveWeather(page);
  await page.goto("/");

  await page.getByRole("button", { name: "Add to calendar" }).click();
  await expect(page.getByRole("link", { name: "Google Calendar" })).toHaveAttribute(
    "href",
    /dates=20260926T120000Z%2F20260926T160000Z/,
  );
  const file = page.waitForEvent("download");
  await page.getByRole("link", { name: "Apple, Outlook and others" }).click();
  expect((await file).suggestedFilename()).toBe("golf.ics");
});

test("doesn't offer one for a round that's been", async ({ page }) => {
  await serveWeather(page, RECORDED);
  await page.goto("/");
  await expect(page.getByText(/recorded from/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Add to calendar" })).toHaveCount(0);
});
