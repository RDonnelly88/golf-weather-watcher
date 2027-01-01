import { describe, expect, it } from "vitest";

import { goingOf, groundOf } from "@/lib/ground";

/** Hours of the same weather, over and over. */
const spell = (hours: number, rain: number, drying = 0) =>
  Array.from({ length: hours }, () => ({ rain, drying }));
/** What's in the ground once that's all happened. */
const after = (...spells: ReturnType<typeof spell>[]) =>
  groundOf([...spells.flat(), { rain: 0, drying: 0 }]).at(-1) ?? Number.NaN;

describe("how wet it is underfoot", () => {
  it("starts an hour with what fell before it, and not what's falling", () => {
    expect(groundOf(spell(3, 2))[0]).toBe(0);
    expect(groundOf(spell(3, 2))[1]).toBe(2);
  });

  it("drains by half in a day, and is all but gone by the end of the week", () => {
    const soaked = spell(1, 20);
    expect(after(soaked, spell(24, 0))).toBeCloseTo(10, 1);
    expect(after(soaked, spell(24 * 5, 0))).toBeLessThan(1);
  });

  it("dries out faster in the sun, and never past dry", () => {
    const soaked = spell(1, 20);
    expect(after(soaked, spell(24, 0, 0.15))).toBeLessThan(after(soaked, spell(24, 0)));
    expect(after(soaked, spell(48, 0, 5))).toBe(0);
  });

  it("doesn't take a gap for a dry spell", () => {
    const hours = [...spell(2, 1), { rain: null, drying: null }, ...spell(2, 0)];
    expect(groundOf(hours).slice(3)).toEqual([null, null]);
  });

  it("has a word for it", () => {
    expect([0, 3, 8, 15, 30].map(goingOf)).toEqual([
      "Firm",
      "Good",
      "Good to soft",
      "Soft",
      "Heavy",
    ]);
  });
});
