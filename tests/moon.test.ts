import { describe, expect, it } from "vitest";

import { litMoon, moonAt, moonName } from "@/lib/moon";

describe("the moon", () => {
  // From the almanac
  it.each([
    ["2024-04-08T18:00", "New"],
    ["2024-04-15T19:00", "First quarter"],
    ["2024-04-23T23:00", "Full"],
    ["2024-05-01T11:00", "Last quarter"],
    ["2026-08-12T17:00", "New"],
    ["2026-08-28T04:00", "Full"],
  ])("on %s is %s", (time, name) => {
    expect(moonName(moonAt(time))).toBe(name);
  });

  it("is lit on the right as it grows and the left as it goes", () => {
    const [growing, going] = [litMoon(0.1, 10), litMoon(0.9, 10)];
    expect(growing).toMatch(/^M0 -10 A10 10 0 0 1 0 10/);
    expect(going).toMatch(/^M0 -10 A10 10 0 0 0 0 10/);
  });

  it("bows out past the middle once it's over half", () => {
    // The same way round both times makes a whole side and a bit more
    expect(litMoon(0.4, 10)).toMatch(/0 0 1 0 10 A8.09 10 0 0 1 0 -10/);
    expect(litMoon(0.1, 10)).toMatch(/0 0 1 0 10 A8.09 10 0 0 0 0 -10/);
  });
});
