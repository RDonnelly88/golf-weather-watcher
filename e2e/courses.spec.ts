import { expect, test } from "@playwright/test";

import { FINE, FOUL, saveCourses, serveWeather } from "./fixtures";

test.describe("the course picker", () => {
  test.beforeEach(async ({ page }) => {
    await serveWeather(page);
    await saveCourses(page, [
      { name: "Somewhere Wet, Scotland", latitude: 55.1, longitude: -4 },
      { name: "Somewhere Dry, Scotland", latitude: 56.1, longitude: -3 },
      { name: "Somewhere Unknown, Scotland", latitude: 57.1, longitude: -3 },
    ]);
    await page.route("**/api/forecast**", (route) => {
      const latitude = new URL(route.request().url()).searchParams.get("latitude");
      if (latitude === "57.1") return route.fulfill({ status: 502, json: { error: "No idea" } });
      if (latitude === "56.1") return route.fulfill({ json: FINE });
      return route.fulfill({ json: FOUL });
    });
    await page.goto("/");
    await page.getByLabel(/^Course,/).click();
  });

  test("scores your round at each of them, and flags the best", async ({ page }) => {
    const yours = page.getByRole("group", { name: "Your courses" }).getByRole("option");
    await expect(yours.nth(0)).toContainText("0 out of 100");
    await expect(yours.nth(1)).toContainText("93 out of 100");
    // One that can't be had says nothing, and doesn't take the rest with it
    await expect(yours.nth(2)).not.toContainText("out of 100");

    await expect(page.getByRole("option", { name: /The best of these/ })).toHaveCount(1);
    await expect(yours.nth(1)).toContainText("The best of these");
  });

  test("works from the keyboard", async ({ page }) => {
    const search = page.getByRole("combobox", { name: "Find a course or a town" });
    await expect(search).toBeFocused();
    await search.press("ArrowDown");
    await expect(page.getByRole("option", { selected: true })).toContainText("Somewhere Dry");
    await search.press("Enter");
    await expect(page.getByLabel("Course, Somewhere Dry, Scotland")).toBeVisible();
  });

  test("goes to one that's been searched for", async ({ page }) => {
    await page.getByRole("combobox", { name: "Find a course or a town" }).fill("carn");
    await page.getByRole("option", { name: /Carnoustie Golf Links/ }).click();
    await expect(page.getByLabel("Course, Carnoustie Golf Links")).toBeVisible();
  });
});
