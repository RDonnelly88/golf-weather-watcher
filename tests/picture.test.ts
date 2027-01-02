import { afterEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/round/picture/route";
import { fetchRound } from "@/lib/open-meteo";

vi.mock(import("@/lib/open-meteo"), async (original) => ({
  ...(await original()),
  fetchRound: vi.fn<typeof fetchRound>(),
}));

const LINK =
  "https://golf.example/round/picture?course=Carnoustie&lat=56.5&lon=-2.7&date=2026-10-02&tee=08:00&hours=3";

const hour = (at: string) => ({
  time: `2026-10-02T${at}`,
  temperature: 16,
  feelsLike: 15,
  humidity: 60,
  dewPoint: 9,
  pressure: 1015,
  windSpeed: 8,
  windGust: 12,
  windDirection: 270,
  cloudCover: 20,
  rainfall: 0,
  rainChance: 5,
  uvIndex: 3,
  visibility: 20,
  ground: 2,
  turf: 12,
  turfGiven: true,
  code: 1,
});

describe("the picture that goes with a shared round", () => {
  afterEach(() => vi.resetAllMocks());

  it("is a picture", async () => {
    vi.mocked(fetchRound).mockResolvedValue({
      hours: [hour("08:00"), hour("09:00"), hour("10:00")],
      sunrise: "2026-10-02T07:00",
      sunset: "2026-10-02T18:45",
      source: "forecast",
      zone: "Europe/London",
    });
    const answer = await GET(new Request(LINK));
    expect(answer.headers.get("content-type")).toBe("image/png");
    // The drawing's only done as it's read, so that's when it goes wrong
    const bytes = new Uint8Array(await answer.arrayBuffer());
    expect(new TextDecoder().decode(bytes.slice(1, 4))).toBe("PNG");
  });

  it("is the usual one without any weather", async () => {
    vi.mocked(fetchRound).mockRejectedValue(new Error("no weather"));
    const answer = await GET(new Request(LINK));
    expect(answer.headers.get("location")).toBe("https://golf.example/opengraph-image.png");
  });
});
