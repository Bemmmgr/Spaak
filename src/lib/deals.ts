/**
 * Offers run in fixed rounds of a few days. The countdown on the offers
 * shows the end of the current round; the demo data reset is meant to run
 * on the same boundaries, so new offers appear when the clock reaches zero.
 */
export const DEALS_ROUND_DAYS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;
/** 1 January 2026, 00:00 in Amsterdam winter time (23:00 UTC): the first round starts here. Rounds keep that UTC hour, so in summer they turn at 01:00. */
const FIRST_ROUND = Date.UTC(2025, 11, 31, 23, 0, 0);

/** When the round running at `now` ends. */
export function dealsRoundEnd(now: number = Date.now()): Date {
  const length = DEALS_ROUND_DAYS * DAY_MS;
  const rounds = Math.floor((now - FIRST_ROUND) / length) + 1;
  return new Date(FIRST_ROUND + rounds * length);
}

/** Which round is running at `now` (0 for the first). Picks the products on offer. */
export function dealsRoundIndex(now: number = Date.now()): number {
  return Math.floor((now - FIRST_ROUND) / (DEALS_ROUND_DAYS * DAY_MS));
}

/** When the round running at `now` began. */
export function dealsRoundStart(now: number = Date.now()): Date {
  return new Date(FIRST_ROUND + dealsRoundIndex(now) * DEALS_ROUND_DAYS * DAY_MS);
}

/** Whole days, hours, minutes and seconds left until `end`, never negative. */
export function timeLeft(end: Date, now: number = Date.now()) {
  const total = Math.max(0, Math.floor((end.getTime() - now) / 1000));
  return {
    days: Math.floor(total / 86_400),
    hours: Math.floor((total % 86_400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}
