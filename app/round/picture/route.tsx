import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import type { RoundSettings } from "@/hooks/useRoundSettings";
import { CACHE_SECONDS } from "@/lib/config";
import { summariseRound } from "@/lib/forecast";
import { fetchRound } from "@/lib/open-meteo";
import { startHourOf } from "@/lib/round";
import { scoreRound } from "@/lib/scoring";
import { backdropOf, readRound, whenOf } from "@/lib/share";

const asset = (name: string) => readFile(join(process.cwd(), "assets/share", name));

/** The round's score and what goes behind it, or null when there isn't a forecast. */
async function scored(round: RoundSettings, signal: AbortSignal) {
  const { course, date, length } = round;
  const asked = { ...course, date, startHour: startHourOf(round), length };
  try {
    const forecast = await fetchRound(asked, signal);
    const { overall } = scoreRound(summariseRound(forecast, asked));
    return { overall, backdrop: backdropOf(forecast.hours, forecast, overall) };
  } catch {
    return null;
  }
}

/**
 * The picture that goes with a shared round: its score, in the sort of weather it's for.
 *
 * Scored when it's asked for, so a link that's sent again next week has next week's answer on it.
 */
export async function GET(request: Request) {
  const round = readRound(Object.fromEntries(new URL(request.url).searchParams));
  const score = round && (await scored(round, request.signal));
  // Better the site's usual picture than a broken one
  if (!round || !score) return Response.redirect(new URL("/opengraph-image.png", request.url));

  const [backdrop, heavy, plain] = await Promise.all([
    asset(`${score.backdrop}.jpg`),
    asset("heavy.ttf"),
    asset("plain.ttf"),
  ]);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        backgroundImage: `url(data:image/jpeg;base64,${backdrop.toString("base64")})`,
        backgroundSize: "1200px 630px",
        color: "#fffdf5",
        textShadow: "0 2px 16px rgb(6 28 44 / 0.5)",
      }}
    >
      <div
        style={{
          marginTop: 34,
          padding: "0 40px",
          fontFamily: "Heavy",
          fontSize: round.course.name.length > 28 ? 40 : 54,
          letterSpacing: "-0.03em",
          textAlign: "center",
        }}
      >
        {round.course.name}
      </div>
      <div style={{ marginTop: 6, fontFamily: "Plain", fontSize: 30 }}>{whenOf(round)}</div>
      <div
        style={{
          fontFamily: "Heavy",
          fontSize: 240,
          lineHeight: 1,
          letterSpacing: "-0.035em",
        }}
      >
        {/* It takes a number for a list of things to draw */}
        {String(score.overall)}
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Heavy", data: heavy, weight: 800 },
        { name: "Plain", data: plain, weight: 600 },
      ],
      headers: { "cache-control": `public, max-age=${CACHE_SECONDS}, s-maxage=${CACHE_SECONDS}` },
    },
  );
}
