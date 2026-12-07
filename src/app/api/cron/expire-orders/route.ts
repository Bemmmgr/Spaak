import { NextRequest, NextResponse } from "next/server";
import { cronAuthorized } from "@/lib/cron/authorized";
import { expireUnpaidOrders } from "@/lib/orders/lifecycle";

// Cancels unpaid orders whose payment window has passed and puts their stock
// back. Vercel Cron calls it with "Authorization: Bearer <CRON_SECRET>"
// (see vercel.json). On the Hobby plan cron runs once a day, so this is a
// backstop: checkout and order pages expire due orders themselves.
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!cronAuthorized(req.headers.get("authorization"))) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  let expired = 0;
  // Batches of 100 until nothing is left, so a backlog clears in one run
  for (let batch = await expireUnpaidOrders(); batch > 0; batch = await expireUnpaidOrders()) {
    expired += batch;
  }
  return NextResponse.json({ expired });
}
