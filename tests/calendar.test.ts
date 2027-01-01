import { describe, expect, it } from "vitest";

import { GET } from "@/app/round/calendar/route";
import { calendarFile, googleLink } from "@/lib/calendar";
import { roundQuery } from "@/lib/share";

const ROUND = {
  course: { name: "St Andrews, Scotland", latitude: 56.3398, longitude: -2.7967 },
  date: "2026-09-26",
  teeTime: "13:30",
  length: 4,
};
const SITE = "https://golf.example";
const NOW = new Date("2026-09-20T08:00:00Z");

/** The way a calendar reads one: long lines put back together first. */
function linesOf(file: string) {
  return file.replaceAll("\r\n ", "").split("\r\n");
}

describe("a round for a calendar", () => {
  it("starts when it does at the course, whatever time that is here", () => {
    const at = (zone: string, date = ROUND.date) =>
      linesOf(calendarFile({ ...ROUND, date }, zone, SITE, NOW)).filter((line) =>
        line.startsWith("DT"),
      );
    expect(at("Europe/London")).toEqual([
      "DTSTAMP:20260920T080000Z",
      "DTSTART:20260926T123000Z",
      "DTEND:20260926T163000Z",
    ]);
    expect(at("Europe/London", "2026-12-26")).toContain("DTSTART:20261226T133000Z");
    expect(at("America/New_York")).toContain("DTSTART:20260926T173000Z");
  });

  it("links back to the forecast", () => {
    const lines = linesOf(calendarFile(ROUND, "Europe/London", SITE, NOW));
    expect(lines).toContain(`URL:${SITE}/round?${roundQuery(ROUND)}`);
    expect(new URL(googleLink(ROUND, "Europe/London", SITE)).searchParams.get("details")).toContain(
      `${SITE}/round?${roundQuery(ROUND)}`,
    );
  });

  it("can't be broken by what a course is called", () => {
    const course = { ...ROUND.course, name: "Høyde; a, b\\c\r\nEND:VEVENT" };
    const lines = linesOf(calendarFile({ ...ROUND, course }, "Europe/Oslo", SITE, NOW));
    expect(lines.filter((line) => line === "END:VEVENT")).toHaveLength(1);
    expect(lines).toContain(String.raw`LOCATION:Høyde\; a\, b\\c END:VEVENT`);
  });

  it("keeps its lines short enough to be read", () => {
    const course = { ...ROUND.course, name: "Ø".repeat(80) };
    const file = calendarFile({ ...ROUND, course }, "Europe/Oslo", SITE, NOW);
    const longest = Math.max(...file.split("\r\n").map((line) => Buffer.byteLength(line)));
    expect(longest).toBeLessThanOrEqual(75);
  });

  it("comes as a file, and only for a round and a zone there are", async () => {
    const ask = (query: string) => GET(new Request(`${SITE}/round/calendar?${query}`));
    const answer = ask(`${roundQuery(ROUND)}&zone=Europe/London`);
    expect(answer.headers.get("content-type")).toMatch("text/calendar");
    expect(await answer.text()).toContain("SUMMARY:Golf at St Andrews\\, Scotland");

    expect(ask(`${roundQuery(ROUND)}&zone=Mars/Olympus`).status).toBe(400);
    expect(ask(roundQuery(ROUND)).status).toBe(400);
    expect(ask("zone=Europe/London").status).toBe(400);
  });
});
