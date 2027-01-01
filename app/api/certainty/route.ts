import { NextResponse } from "next/server";
import { z } from "zod";

import { certaintyOf } from "@/lib/certainty";
import { CERTAINTY, OUTLOOK, ROUND } from "@/lib/config";
import { fetchOutlook, fetchVariations } from "@/lib/open-meteo";

/**
 * How sure the fortnight's forecast is, as the range of scores each tee time could turn out to have.
 *
 * Worked out here rather than in the browser because it's thirty-odd forecasts going in and two numbers an hour coming
 * out. It's also why it's asked for separately: the grid doesn't wait for it, and does without if it doesn't come.
 */

const Query = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  length: z.coerce.number().int().min(ROUND.lengths[0]).max(12),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = Query.safeParse(Object.fromEntries(searchParams));

  if (!parsed.success) {
    return NextResponse.json({ error: "That isn't a round anyone could play." }, { status: 400 });
  }

  const { length, ...place } = parsed.data;
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(CERTAINTY.timeoutMs)]);
  try {
    const [forecast, variations] = await Promise.all([
      fetchOutlook({ ...place, days: OUTLOOK.days }, signal),
      fetchVariations({ ...place, days: OUTLOOK.days }, signal),
    ]);
    return NextResponse.json(certaintyOf(forecast, variations, length, new Date()), {
      headers: {
        "cache-control": `public, s-maxage=${CERTAINTY.cacheSeconds}, stale-while-revalidate=${CERTAINTY.cacheSeconds}`,
      },
    });
  } catch {
    return NextResponse.json({ error: "Nobody can say how sure it is." }, { status: 502 });
  }
}
