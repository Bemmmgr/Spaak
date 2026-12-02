import type { Order } from "@/types";
import { Resend } from "resend";
import { SENDER_EMAIL, APP_NAME } from "@/lib/constants";
// require("dotenv").config();
import "dotenv/config";
import PurchaseReceiptEmail from "./purchase-receipt";

export const sendPurchaseReceipt = async ({ order }: { order: Order }) => {
  // Created per call, so building the app does not require the API key
  const resend = new Resend(process.env.RESEND_API_KEY as string);
  await resend.emails.send({
    from: `${APP_NAME} <${SENDER_EMAIL}>`,
    to: order.user.email,
    subject: `Order Confirmation ${order.id}`,
    react: <PurchaseReceiptEmail order={order} />,
  });
};
