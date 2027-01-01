import type { Metadata } from "next";

import RoundPage from "@/components/RoundPage";
import { readRound, roundQuery, whenOf } from "@/lib/share";

/** Somebody's round, opened from a link. The same page, already set to it. */
export async function generateMetadata({ searchParams }: PageProps<"/round">): Promise<Metadata> {
  const round = readRound(await searchParams);
  // Every link's the same page as far as a search engine's concerned
  if (!round) return { alternates: { canonical: "/" } };

  const title = `${round.course.name}, ${whenOf(round)}`;
  const images = [
    {
      url: `/round/picture?${roundQuery(round)}`,
      width: 1200,
      height: 630,
      alt: `A wee golfer and a collie, playing ${title}`,
    },
  ];
  return {
    title,
    alternates: { canonical: "/" },
    openGraph: {
      title,
      images,
      siteName: "Golf Weather Watcher",
      type: "website",
      locale: "en_GB",
    },
    twitter: { card: "summary_large_image", title, images },
  };
}

export default function Page() {
  return <RoundPage />;
}
