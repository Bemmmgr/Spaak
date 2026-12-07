import { NextRequest, NextResponse } from "next/server";
import { cronAuthorized } from "@/lib/cron/authorized";
import { createPrismaClient } from "@/db/prisma";
import { resetDemoData } from "@/db/reset";
import { DEMO_ACCOUNT_EMAILS } from "@/lib/demo";
import { dealsRoundStart } from "@/lib/deals";

// Puts the public demo back to a fresh state once per offers round, so the
// countdown on the offers and the data change together. Vercel Cron calls
// this daily just after Amsterdam midnight (vercel.json); it only resets when
// a new round has begun since the last reset. ?force=1 resets regardless.
export const dynamic = "force-dynamic";
// Rebuilding the catalogue and some 150 orders takes a while
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  if (!cronAuthorized(req.headers.get("authorization"))) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const db = createPrismaClient();
  try {
    const now = Date.now();
    const roundStart = dealsRoundStart(now);
    // The shared admin account is recreated by every reset, so its age says when the last one ran
    const admin = await db.user.findFirst({ where: { email: DEMO_ACCOUNT_EMAILS[0] }, select: { createdAt: true } });
    const force = req.nextUrl.searchParams.get("force") === "1";
    if (!force && admin && admin.createdAt >= roundStart) {
      return NextResponse.json({ reset: false, lastReset: admin.createdAt, roundStart });
    }

    const result = await resetDemoData(db, now);
    return NextResponse.json({ reset: true, roundStart, ...result });
  } finally {
    await db.$disconnect();
  }
}
