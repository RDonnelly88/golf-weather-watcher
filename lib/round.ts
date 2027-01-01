/** The tee time as an hour of the day, which is all the model is asked for. */
export function startHourOf({ teeTime }: { teeTime: string }): number {
  return Number(teeTime.slice(0, 2));
}
