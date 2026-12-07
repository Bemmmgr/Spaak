import { describe, expect, test } from "@jest/globals";
import { DEALS_ROUND_DAYS, dealsRoundEnd, dealsRoundIndex, dealsRoundStart, timeLeft } from "@/lib/deals";
import { onOfferInRound } from "@/db/demo-data";

describe("offer rounds", () => {
  test("a round ends at Amsterdam midnight, a whole number of rounds after the first", () => {
    const end = dealsRoundEnd(Date.parse("2026-12-07T06:00:00Z"));
    expect(end.getUTCHours()).toBe(23);
    expect((end.getTime() - Date.UTC(2025, 11, 31, 23)) % (DEALS_ROUND_DAYS * 86_400_000)).toBe(0);
    expect(end.getTime()).toBeGreaterThan(Date.parse("2026-12-07T06:00:00Z"));
  });

  test("the next round starts the moment one ends", () => {
    const end = dealsRoundEnd(Date.parse("2026-12-07T06:00:00Z"));
    expect(dealsRoundEnd(end.getTime() - 1)).toEqual(end);
    expect(dealsRoundEnd(end.getTime()).getTime()).toBe(end.getTime() + DEALS_ROUND_DAYS * 86_400_000);
  });

  test("time left is split into days, hours, minutes and seconds", () => {
    const now = Date.parse("2026-12-07T00:00:00Z");
    expect(timeLeft(new Date(now + ((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000), now)).toEqual({ days: 2, hours: 3, minutes: 4, seconds: 5 });
    expect(timeLeft(new Date(now - 1000), now)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  });

  test("a round runs from its start to its end", () => {
    const now = Date.parse("2026-12-07T06:00:00Z");
    expect(dealsRoundEnd(now).getTime() - dealsRoundStart(now).getTime()).toBe(DEALS_ROUND_DAYS * 86_400_000);
    expect(dealsRoundStart(now).getTime()).toBeLessThanOrEqual(now);
    expect(dealsRoundIndex(dealsRoundEnd(now).getTime())).toBe(dealsRoundIndex(now) + 1);
  });

  test("each round puts a different sixth of the products on offer", () => {
    const onOffer = (round: number) => Array.from({ length: 60 }, (_, i) => i).filter((i) => onOfferInRound(i, round));
    expect(onOffer(0)).toHaveLength(10);
    expect(onOffer(1)).toHaveLength(10);
    expect(onOffer(1).some((i) => onOffer(0).includes(i))).toBe(false);
    expect(onOffer(6)).toEqual(onOffer(0));
  });
});
