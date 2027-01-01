import { queryOptions, useQueries, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import type { RoundSettings } from "@/hooks/useRoundSettings";
import { fetchCertainty, fetchForecast, fetchOutlook, fetchPlaces } from "@/lib/api";
import { CERTAINTY, SEARCH, type Course } from "@/lib/config";
import {
  summariseRound,
  type Certainty,
  type OutlookForecast,
  type RoundForecast,
} from "@/lib/forecast";
import type { Place } from "@/lib/places";
import { startHourOf } from "@/lib/round";
import { lookOf, type Look } from "@/lib/scene";
import { scoreRound } from "@/lib/scoring";
import { describeSky, type Sky } from "@/lib/weather-codes";

/** Keyed on everything the answer depends on, so changing the tee time asks again and changing it back is free. */
function forecastFor(settings: RoundSettings, ready: boolean) {
  const { course, date, length } = settings;
  const { latitude, longitude } = course;
  const startHour = startHourOf(settings);

  return queryOptions<RoundForecast>({
    queryKey: ["forecast", latitude, longitude, date, startHour, length],
    queryFn: ({ signal }) =>
      fetchForecast({ latitude, longitude, date, startHour, length }, signal),
    enabled: ready && date !== "",
  });
}

/**
 * The forecast for the round currently described by the form.
 *
 * It runs on its own rather than behind a button, so there's no state where the form says one thing and the scores
 * below it describe another.
 */
export function useForecast(settings: RoundSettings, ready: boolean) {
  return useQuery(forecastFor(settings, ready));
}

export type CourseScore = { overall: number; look: Look; sky: Sky };

/**
 * What the same round would score somewhere else, for each of these courses.
 *
 * Undefined while it's being asked for, and null if there isn't an answer. The sky's the one halfway round.
 */
export function useCourseScores(
  courses: Course[],
  settings: RoundSettings,
  ready: boolean,
): (CourseScore | null | undefined)[] {
  const answers = useQueries({
    queries: courses.map((course) => forecastFor({ ...settings, course }, ready)),
  });

  return answers.map(({ data, isError }) => {
    const halfway = data?.hours.at(Math.floor(data.hours.length / 2));
    if (!data || !halfway) return isError || data ? null : undefined;
    const request = { startHour: startHourOf(settings), length: settings.length };
    return {
      overall: scoreRound(summariseRound(data, request)).overall,
      look: lookOf(halfway, data),
      sky: describeSky(halfway.code),
    };
  });
}

/**
 * The week ahead at one course.
 *
 * Keyed on the course alone. The round length decides how each window is
 * scored but not what weather is in it, so changing it re-scores what is
 * already here rather than asking again.
 */
export function useOutlook(course: Course, ready: boolean) {
  return useQuery<OutlookForecast>({
    queryKey: ["outlook", course.latitude, course.longitude],
    queryFn: ({ signal }) => fetchOutlook(course, signal),
    enabled: ready,
  });
}

/** How sure that week is. An extra: nothing waits for it, and nothing's said if it doesn't come. */
export function useCertainty(course: Course, length: number, ready: boolean) {
  return useQuery<Certainty>({
    queryKey: ["certainty", course.latitude, course.longitude, length],
    queryFn: ({ signal }) => fetchCertainty(course, length, signal),
    enabled: ready,
    retry: false,
    staleTime: CERTAINTY.cacheSeconds * 1000,
  });
}

/**
 * Course search, one request per pause rather than one per keystroke.
 *
 * The debounce is in front of the query key rather than around the fetch, so
 * React Query still owns caching and cancellation: typing "carnou" and then
 * deleting back to a term already searched costs nothing.
 */
export function usePlaceSearch(term: string) {
  const [settled, setSettled] = useState(term);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(term), SEARCH.debounceMs);
    return () => clearTimeout(timer);
  }, [term]);

  const query = useQuery<Place[]>({
    queryKey: ["places", settled],
    queryFn: ({ signal }) => fetchPlaces(settled, signal),
    enabled: settled.trim().length >= SEARCH.minQueryLength,
  });

  return {
    ...query,
    /** True while the typing has outrun the last search. */
    pending: settled !== term,
  };
}
