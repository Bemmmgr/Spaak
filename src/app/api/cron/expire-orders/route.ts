import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { expireUnpaidOrders } from "@/lib/orders/lifecycle";

// Cancels unpaid orders whose payment window has passed and puts their stock
// back. Vercel Cron calls it with "Authorization: Bearer <CRON_SECRET>"
// (see vercel.json). On the Hobby plan cron runs once a day, so this is a
// backstop: checkout and order pages expire due orders themselves.
export const dynamic = "force-dynamic";

function authorized(header: string | null) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !header) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(req: NextRequest) {
  if (!authorized(req.headers.get("authorization"))) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  let expired = 0;
  // Batches of 100 until nothing is left, so a backlog clears in one run
  for (let batch = await expireUnpaidOrders(); batch > 0; batch = await expireUnpaidOrders()) {
    expired += batch;
  }
  return NextResponse.json({ expired });
}
