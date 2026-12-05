import "server-only";
import { prisma } from "@/db/prisma";
import { sendWithdrawalConfirmation } from "@/email";
import { isUniqueClash, newWithdrawalNumber } from "@/lib/order-number";
import { issueRefund } from "@/lib/payments/refunds";
import type { SiteLocale } from "@/lib/utils";
import { releaseStock, transitionOrder } from "./lifecycle";
import { canWithdraw, withdrawalAmounts, WithdrawalError } from "./withdrawal";

// Withdrawals in the database. The rules are in ./withdrawal.ts.
//
// Declaring a withdrawal locks the order row, so two declarations for the
// same order cannot both take the same items. If nothing has shipped yet,
// the goods never left: their stock is released and the refund is issued
// straight away. Otherwise the withdrawal waits until the admin records the
// goods as received, as at large Dutch webshops.

export type DeclareInput = {
  orderId: string;
  items: { variantId: string; qty: number }[];
  name: string;
  email: string;
  locale: SiteLocale;
  reason?: string;
};

export type DeclareResult = {
  number: string;
  total: string;
  needsReturn: boolean;
  refund: "issued" | "failed" | "after-return";
};

async function createWithdrawal(input: DeclareInput, number: string) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT 1 FROM "Order" WHERE "id" = ${input.orderId}::uuid FOR UPDATE`;
    const order = await tx.order.findUnique({
      where: { id: input.orderId },
      include: { orderItems: true, withdrawals: { select: { items: { select: { variantId: true, qty: true } } } } },
    });
    if (!order || !canWithdraw(order)) {
      throw new WithdrawalError("withdrawalClosed", "This order can no longer be withdrawn");
    }

    const amounts = withdrawalAmounts(order, input.items);
    const notShipped = order.status === "PAID";
    const now = new Date();

    const withdrawal = await tx.withdrawal.create({
      data: {
        number,
        orderId: order.id,
        name: input.name,
        email: input.email,
        locale: input.locale,
        reason: input.reason ?? null,
        itemsAmount: amounts.itemsAmount,
        shippingAmount: amounts.shippingAmount,
        // Nothing to send back when nothing was sent
        status: notShipped ? "RECEIVED" : "REQUESTED",
        receivedAt: notShipped ? now : null,
        items: {
          create: amounts.lines.map((line) => ({
            variantId: line.variantId,
            qty: line.qty,
            price: line.price,
            name: line.name,
            variant: line.variant,
          })),
        },
      },
    });

    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        fromStatus: order.status,
        toStatus: order.status,
        actor: "customer",
        note: `Withdrawal ${number} declared (${amounts.full ? "all remaining items" : "part of the order"})`,
      },
    });

    if (notShipped) {
      await releaseStock(tx, amounts.lines);
      if (amounts.full) {
        await transitionOrder(tx, {
          orderId: order.id,
          from: "PAID",
          to: "CANCELLED",
          actor: "customer",
          note: `Withdrawn in full before shipping (${number})`,
          data: { cancelledAt: now, cancelReason: "WITHDRAWN" },
        });
      }
    }

    return { withdrawal, order, amounts, notShipped };
  });
}

/**
 * Records a withdrawal declaration, refunds it at once when nothing has
 * shipped, and sends the acknowledgement email.
 */
export async function declareWithdrawal(input: DeclareInput): Promise<DeclareResult> {
  let created: Awaited<ReturnType<typeof createWithdrawal>> | undefined;
  for (let attempt = 0; attempt < 3 && !created; attempt++) {
    try {
      created = await createWithdrawal(input, newWithdrawalNumber());
    } catch (error) {
      // A clash on the random number (very unlikely) retries with a new one
      if (!isUniqueClash(error, "number") || attempt === 2) throw error;
    }
  }
  if (!created) throw new Error("Withdrawal not created");
  const { withdrawal, order, amounts, notShipped } = created;

  let refund: DeclareResult["refund"] = "after-return";
  if (notShipped) refund = (await refundWithdrawal(withdrawal.id)) ? "issued" : "failed";

  try {
    await sendWithdrawalConfirmation({
      to: input.email,
      locale: input.locale,
      name: input.name,
      number: withdrawal.number,
      orderNumber: order.orderNumber,
      requestedAt: withdrawal.requestedAt,
      items: amounts.lines,
      total: amounts.total,
      needsReturn: !notShipped,
    });
  } catch (error) {
    // The withdrawal stands; the page shows the same confirmation
    console.error(`Could not send withdrawal confirmation ${withdrawal.number}:`, error);
  }

  return { number: withdrawal.number, total: amounts.total, needsReturn: !notShipped, refund };
}

/**
 * Refunds a withdrawal whose goods are back (or never left). Returns false
 * when the provider refused; the withdrawal then stays RECEIVED and the admin
 * can retry.
 */
export async function refundWithdrawal(withdrawalId: string) {
  const withdrawal = await prisma.withdrawal.findUnique({ where: { id: withdrawalId } });
  if (!withdrawal || withdrawal.status !== "RECEIVED") return false;

  const amount = (Number(withdrawal.itemsAmount) + Number(withdrawal.shippingAmount)).toFixed(2);
  try {
    const refund = await issueRefund({ orderId: withdrawal.orderId, withdrawalId, amount, reason: "WITHDRAWAL" });
    if (refund.status === "FAILED") return false;
  } catch (error) {
    console.error(`Refund for withdrawal ${withdrawal.number} failed:`, error);
    return false;
  }

  await prisma.withdrawal.updateMany({
    where: { id: withdrawalId, status: "RECEIVED" },
    data: { status: "REFUNDED", refundedAt: new Date() },
  });
  return true;
}

/** Admin: the returned goods arrived. Puts them back in stock, then refunds. */
export async function receiveWithdrawal(withdrawalId: string) {
  const received = await prisma.$transaction(async (tx) => {
    const { count } = await tx.withdrawal.updateMany({
      where: { id: withdrawalId, status: "REQUESTED" },
      data: { status: "RECEIVED", receivedAt: new Date() },
    });
    if (count === 0) return false;

    const withdrawal = await tx.withdrawal.findUnique({ where: { id: withdrawalId }, include: { items: true } });
    if (!withdrawal) return false;
    await releaseStock(tx, withdrawal.items);
    const order = await tx.order.findUnique({ where: { id: withdrawal.orderId }, select: { status: true } });
    if (order) {
      await tx.orderEvent.create({
        data: {
          orderId: withdrawal.orderId,
          fromStatus: order.status,
          toStatus: order.status,
          actor: "admin",
          note: `Return ${withdrawal.number} received`,
        },
      });
    }
    return true;
  });
  if (!received) throw new Error("This return is not waiting to be received");

  return refundWithdrawal(withdrawalId);
}
