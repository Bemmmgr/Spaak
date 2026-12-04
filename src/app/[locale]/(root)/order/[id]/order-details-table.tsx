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
import { Button } from "@/components/ui/button";
import { Order } from "@/types";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { formatCurrency, formatDateTime, formatId, type SiteLocale } from "@/lib/utils";
import { CURRENCY } from "@/lib/constants";

import {
  PayPalButtons,
  PayPalScriptProvider,
  usePayPalScriptReducer,
} from "@paypal/react-paypal-js";
import {
  createPayPalOrder,
  approvePayPalOrder,
  updateOrderToPaidCOD,
  deliverOrder,
} from "@/lib/actions/order.actions";
import { toast } from "sonner";
import StripePayment from "./stripe-payment";

const PrintLoadingState = () => {
  const [{ isPending, isRejected }] = usePayPalScriptReducer();
  const t = useTranslations("Order");

  if (isPending) return t("paypalLoading");
  if (isRejected) return t("paypalLoadFailed");

  return null;
};

const MarkAsPaidButton = ({ orderId }: { orderId: string }) => {
  const router = useRouter();
  const t = useTranslations("Order");
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const response = await updateOrderToPaidCOD(orderId);

          if (!response.success) {
            toast.error(response.message);
            return;
          }

          toast.success(response.message);
          router.refresh();
        })
      }
    >
      {isPending ? t("processing") : t("markPaid")}
    </Button>
  );
};

const MarkAsDeliveredButton = ({ orderId }: { orderId: string }) => {
  const router = useRouter();
  const t = useTranslations("Order");
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const response = await deliverOrder(orderId);

          if (!response.success) {
            toast.error(response.message);
            return;
          }

          toast.success(response.message);
          router.refresh();
        })
      }
    >
      {isPending ? t("processing") : t("markDelivered")}
    </Button>
  );
};

// order details table
const OrderDetailsTable = ({
  order,
  paypalClientId,
  isAdmin,
  stripeClientSecret,
}: {
  order: Omit<Order, "paymentResult">;
  paypalClientId: string;
  isAdmin: boolean;
  stripeClientSecret: string | null;
}) => {
  const router = useRouter();
  const t = useTranslations("Order");
  const tc = useTranslations("Checkout");
  const locale = useLocale() as SiteLocale;
  const money = (amount: string | number) => formatCurrency(amount, locale);

  const {
    id,
    shippingAddress,
    orderItems,
    itemsPrice,
    shippingPrice,
    taxPrice,
    totalPrice,
    paymentMethod,
    isDelivered,
    isPaid,
    paidAt,
    deliveredAt,
  } = order;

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
      <h1 className="py-4 text-2xl">{t("heading", { id: formatId(id) })}</h1>

      <div className="grid gap-5 md:grid-cols-3">
        <div className="space-y-4 md:col-span-2">
          <Card className="border py-0">
            <CardContent className="space-y-3 p-4">
              <h2 className="text-xl">{tc("paymentTitle")}</h2>
              <p className="text-sm">{tc.has(`methods.${paymentMethod}`) ? tc(`methods.${paymentMethod}`) : paymentMethod}</p>

              {isPaid ? (
                <Badge variant="secondary">
                  {t("paidAt", { date: formatDateTime(paidAt!, locale).dateTime })}
                </Badge>
              ) : (
                <Badge variant="destructive">{t("notPaid")}</Badge>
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

              {isDelivered ? (
                <Badge variant="secondary">
                  {t("deliveredAt", { date: formatDateTime(deliveredAt!, locale).dateTime })}
                </Badge>
              ) : (
                <Badge variant="destructive">{t("notDelivered")}</Badge>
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
                          <Image
                            src={item.image}
                            alt={item.name}
                            width={64}
                            height={64}
                            className="rounded object-cover"
                          />
                          <span className="whitespace-normal">
                            {item.name}
                            {item.variant && <span className="block text-xs text-muted-foreground">{variantLabelFor(item.variant, locale)}</span>}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell className="text-center">{item.qty}</TableCell>
                      <TableCell className="text-right">
                        {money(item.price)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="border py-0">
            <CardContent className="space-y-4 p-4">
              <div className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <span>{tc("itemsPrice")}</span>
                  <span>{money(itemsPrice)}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span>{tc("taxPrice")}</span>
                  <span>{money(taxPrice)}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span>{tc("shippingPrice")}</span>
                  <span>{money(shippingPrice)}</span>
                </div>
                <div className="flex justify-between gap-4 font-medium">
                  <span>{tc("totalPrice")}</span>
                  <span>{money(totalPrice)}</span>
                </div>
              </div>

              {/* paypal payment */}
              {!isPaid && paymentMethod === "PayPal" && (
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
              {!isPaid && paymentMethod === "Stripe" && stripeClientSecret && (
                <StripePayment
                  priceInCents={Number(order.totalPrice) * 100}
                  orderId={order.id}
                  clientSecret={stripeClientSecret}
                />
              )}

              {/* Cash on delivery */}
              {isAdmin && !isPaid && paymentMethod === "CashOnDelivery" && (
                <MarkAsPaidButton orderId={order.id} />
              )}

              {isAdmin && isPaid && !isDelivered && (
                <MarkAsDeliveredButton orderId={order.id} />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
};

export default OrderDetailsTable;
