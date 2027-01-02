import { describe, expect, it } from "vitest";

import { turfOf } from "@/lib/frost";

const spell = (hours: number, surface: number) => Array.from({ length: hours }, () => surface);

describe("how frozen the course is", () => {
  it("is as cold as the surface when nothing's been frozen", () => {
    expect(turfOf([4, 2, 6])).toEqual([4, 2, 6]);
  });

  it("stays at nought after a hard night until it's thawed, however mild it's got", () => {
    const morning = turfOf([...spell(10, -3), ...spell(6, 4)]).slice(10);
    expect(morning).toEqual([0, 0, 0, 4, 4, 4]);
  });

  it("takes longer over a harder frost", () => {
    const thaw = (night: number) =>
      turfOf([...spell(10, night), ...spell(24, 3)]).filter((turf) => turf === 0).length;
    expect(thaw(-4)).toBeGreaterThan(thaw(-1));
  });

  it("is over a touch of frost within the hour", () => {
    expect(turfOf([-0.5, 2, 2])).toEqual([-0.5, 0, 2]);
  });

  it("says nothing of an hour nobody did, and remembers the frost past it", () => {
    expect(turfOf([-5, null, 1])).toEqual([-5, null, 0]);
  });
});
