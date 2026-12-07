"use client";

import { useLocale, useTranslations } from "next-intl";
import { variantLabelFor } from "@/lib/i18n/catalog-terms";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Order } from "@/types";
import ProductVisual, { categoryOfPhoto } from "@/components/shared/product/product-visual";
import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
import { formatCurrency, formatDateTime, type SiteLocale } from "@/lib/utils";
import { CURRENCY } from "@/lib/constants";

import {
  PayPalButtons,
  PayPalScriptProvider,
  usePayPalScriptReducer,
} from "@paypal/react-paypal-js";
import {
  createPayPalOrder,
  approvePayPalOrder,
} from "@/lib/actions/order.actions";
import { isPaymentDue } from "@/lib/orders/status";
import OrderStatusBadge from "@/components/shared/order-status-badge";
import { CancelOrderButton, MarkAsDeliveredButton, ShipOrderForm } from "./order-actions";
import { WithdrawalsCard, WithdrawButton } from "./withdrawal-panel";
import { toast } from "sonner";
import StripePayment from "./stripe-payment";

const PrintLoadingState = () => {
  const [{ isPending, isRejected }] = usePayPalScriptReducer();
  const t = useTranslations("Order");

  if (isPending) return t("paypalLoading");
  if (isRejected) return t("paypalLoadFailed");

  return null;
};

// order details table
const OrderDetailsTable = ({
  order,
  paypalClientId,
  isAdmin,
  paymentProcessing,
}: {
  order: Omit<Order, "paymentResult">;
  paypalClientId: string;
  isAdmin: boolean;
  paymentProcessing: boolean;
}) => {
  const router = useRouter();
  const t = useTranslations("Order");
  const tc = useTranslations("Checkout");
  const ts = useTranslations("OrderStatus");
  const locale = useLocale() as SiteLocale;
  const money = (amount: string | number) => formatCurrency(amount, locale);

  const {
    shippingAddress,
    orderItems,
    itemsPrice,
    shippingPrice,
    taxPrice,
    totalPrice,
    paymentMethod,
    status,
    expiresAt,
    paidAt,
    carrier,
    trackingNumber,
    shippedAt,
    deliveredAt,
    cancelledAt,
    cancelReason,
  } = order;
  const when = (date: Date | string) => formatDateTime(date, locale).dateTime;
  const canPay = isPaymentDue(order);
  const isShipped = status === "SHIPPED" || status === "DELIVERED";
  const withdrawnQty = (variantId: string) =>
    (order.withdrawals ?? []).flatMap((w) => w.items).filter((i) => i.variantId === variantId).reduce((sum, i) => sum + i.qty, 0);

  const handleCreatePayPalOrder = async () => {
    const response = await createPayPalOrder(order.id);
    if (!response.success || !response.data) {
      const message = response.message || t("paypalCreateFailed");
      toast.error(message);
      throw new Error(message);
    }

    return response.data;
  };

  const handleApprovePayPalOrder = async (data: { orderID: string }) => {
    if (!data.orderID) {
      toast.error(t("paypalNoOrderId"));
      return;
    }

    const response = await approvePayPalOrder(order.id, data);

    if (!response.success) {
      toast.error(response.message);
      return;
    }

    toast.success(response.message);
    router.refresh();
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 py-4">
        <h1 className="h2-bold">{t("heading", { id: order.orderNumber })}</h1>
        <OrderStatusBadge status={status} label={ts(status)} />
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <div className="space-y-4 md:col-span-2">
          <Card className="border py-0">
            <CardContent className="space-y-3 p-4">
              <h2 className="text-xl">{tc("paymentTitle")}</h2>
              <p className="text-sm">{tc.has(`methods.${paymentMethod}`) ? tc(`methods.${paymentMethod}`) : paymentMethod}</p>

              {paidAt && (
                <Badge variant="secondary">{t("paidAt", { date: when(paidAt) })}</Badge>
              )}
              {canPay && expiresAt && (
                <>
                  <Badge variant="destructive">{t("notPaid")}</Badge>
                  <p className="text-sm text-muted-foreground">
                    {t("payBefore", { time: formatDateTime(expiresAt, locale).timeOnly })}
                  </p>
                </>
              )}
              {status === "CANCELLED" && (
                <div className="space-y-2 text-sm">
                  {cancelledAt && <Badge variant="outline">{t("cancelledAt", { date: when(cancelledAt) })}</Badge>}
                  {cancelReason && t.has(`cancelReasons.${cancelReason}`) && (
                    <p className="text-muted-foreground">{t(`cancelReasons.${cancelReason}`)}</p>
                  )}
                  {paidAt && <p>{t("refundPending")}</p>}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border py-0">
            <CardContent className="space-y-3 p-4">
              <h2 className="text-xl">{tc("shippingTitle")}</h2>

              <div className="text-sm leading-6">
                <p>{shippingAddress.fullName}</p>
                <p>
                  {shippingAddress.streetAddress}, {shippingAddress.city}{" "}
                  {shippingAddress.postalCode}, {shippingAddress.country}
                </p>
              </div>

              {isShipped && shippedAt && (
                <div className="space-y-1 text-sm">
                  <p>{t("shippedWith", { carrier: carrier ?? "", date: when(shippedAt) })}</p>
                  {trackingNumber && <p className="font-mono">{t("trackingCode", { code: trackingNumber })}</p>}
                </div>
              )}
              {status === "DELIVERED" && deliveredAt ? (
                <Badge variant="secondary">{t("deliveredAt", { date: when(deliveredAt) })}</Badge>
              ) : (
                status !== "CANCELLED" && !isShipped && <Badge variant="outline">{t("notShipped")}</Badge>
              )}
            </CardContent>
          </Card>

          <Card className="border py-0">
            <CardContent className="space-y-3 p-4">
              <h2 className="text-xl">{tc("items")}</h2>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{tc("item")}</TableHead>
                    <TableHead className="w-32 text-center">{tc("quantity")}</TableHead>
                    <TableHead className="w-32 text-right">{tc("price")}</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {orderItems.map((item) => (
                    <TableRow key={`${item.orderId}-${item.variantId}`}>
                      <TableCell>
                        <Link
                          href={`/product/${item.slug}`}
                          className="flex min-w-72 items-center gap-4"
                        >
                          <ProductVisual
                            src={item.image}
                            alt=""
                            categorySlug={categoryOfPhoto(item.image)}
                            sizes="64px"
                            className="size-16 shrink-0 rounded-xl"
                            iconClassName="size-6"
                          />
                          <span className="whitespace-normal">
                            {item.name}
                            {item.variant && <span className="block text-xs text-muted-foreground">{variantLabelFor(item.variant, locale)}</span>}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell className="text-center">
                        {item.qty}
                        {withdrawnQty(item.variantId) > 0 && (
                          <span className="block text-xs text-muted-foreground">
                            {t("withdrawnQty", { qty: withdrawnQty(item.variantId) })}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {money(item.price)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          <WithdrawalsCard order={order} isAdmin={isAdmin} />
        </div>

        <div>
          <Card className="border py-0">
            <CardContent className="space-y-4 p-4">
              <div className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <span>{tc("itemsPrice")}</span>
                  <span>{money(itemsPrice)}</span>
                </div>
                {Number(order.discountPrice) > 0 && (
                  <div className="flex justify-between gap-4">
                    <span>{tc("discount", { code: order.couponCode ?? "" })}</span>
                    <span>−{money(order.discountPrice)}</span>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <span>{tc("shippingPrice")}</span>
                  <span>{Number(shippingPrice) === 0 ? tc("free") : money(shippingPrice)}</span>
                </div>
                <div className="flex justify-between gap-4 font-medium">
                  <span>{tc("totalPrice")}</span>
                  <span>{money(totalPrice)}</span>
                </div>
                <div className="flex justify-between gap-4 text-muted-foreground">
                  <span>{tc("taxPrice")}</span>
                  <span>{money(taxPrice)}</span>
                </div>
              </div>

              {/* paypal payment */}
              {canPay && paymentMethod === "PayPal" && (
                <div>
                  <PayPalScriptProvider
                    options={{
                      clientId: paypalClientId,
                      currency: CURRENCY,
                      intent: "capture",
                    }}
                  >
                    <PrintLoadingState />
                    <PayPalButtons
                      createOrder={handleCreatePayPalOrder}
                      onApprove={handleApprovePayPalOrder}
                      onCancel={() => toast.message(t("paymentCancelled"))}
                      onError={(error) => {
                        console.error("PayPal error", error);
                        toast.error(t("paypalFailed"));
                      }}
                    />
                  </PayPalScriptProvider>
                </div>
              )}

              {/* Stripe Payment */}
              {canPay && paymentMethod === "Stripe" && !paymentProcessing && (
                <StripePayment amountInCents={Math.round(Number(totalPrice) * 100)} orderId={order.id} />
              )}

              {/* Payments run in test mode; say how to pay without a real card */}
              {canPay && !paymentProcessing && (
                <p className="rounded-xl bg-tag/40 p-3 text-[13px] leading-relaxed">
                  {paymentMethod === "PayPal" ? t("testModePayPal") : t("testModeStripe")}
                </p>
              )}
              {canPay && paymentProcessing && (
                <p className="text-sm text-muted-foreground">{t("paymentProcessing")}</p>
              )}

              {canPay && !paymentProcessing && <CancelOrderButton orderId={order.id} />}

              {!isAdmin && <WithdrawButton order={order} />}

              {isAdmin && status === "PAID" && <ShipOrderForm orderId={order.id} />}
              {isAdmin && status === "SHIPPED" && <MarkAsDeliveredButton orderId={order.id} />}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
};

export default OrderDetailsTable;
