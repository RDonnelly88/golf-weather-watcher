import { describe, expect, it } from "vitest";

import { sunHeight, sunOverhead } from "@/lib/sun";

const ST_ANDREWS = 56.34;
/** At midday, to the nearest degree. */
const midday = (date: string, latitude: number) =>
  Math.round(sunHeight(0.5, sunOverhead(date), latitude));

describe("how high the sun gets", () => {
  // Ninety, less how far north you are, and then up to 23.44 either way
  it.each([
    ["the longest day", "2026-06-21", 57],
    ["the shortest", "2026-12-21", 10],
    ["the start of January", "2027-01-02", 11],
    ["the end of September", "2026-09-22", 34],
  ])("is right for St Andrews on %s", (_, date, degrees) => {
    expect(Math.abs(midday(date, ST_ANDREWS) - degrees)).toBeLessThanOrEqual(1);
  });

  it("has summer in December south of the equator", () => {
    expect(midday("2026-12-21", -37.8)).toBeGreaterThan(70);
    expect(midday("2026-06-21", -37.8)).toBeLessThan(30);
  });

  it("is on the horizon at either end of the day", () => {
    for (const date of ["2026-01-02", "2026-04-10", "2026-06-21"]) {
      for (const end of [0, 1]) {
        expect(sunHeight(end, sunOverhead(date), ST_ANDREWS)).toBeCloseTo(0, 5);
      }
    }
  });

  it("stays up all night in the Arctic", () => {
    expect(sunHeight(0, sunOverhead("2026-06-21"), 70)).toBeGreaterThan(0);
  });
});
