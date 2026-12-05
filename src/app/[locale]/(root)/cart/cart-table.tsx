"use client";

import { useLocale, useTranslations } from "next-intl";
import { variantLabelFor } from "@/lib/i18n/catalog-terms";
import type { SiteLocale } from "@/lib/utils";
import { FREE_SHIPPING_MIN_PRICE } from "@/lib/constants";

import { Cart } from "@/types";
import { toast } from "sonner";
import { useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { addItemToCart, removeItemFromCart } from "@/lib/actions/cart.actions";
import { formatCurrency } from "@/lib/utils";

import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, Loader, Minus, Plus } from "lucide-react";
import type { CartSummary } from "@/lib/data/cart-summary";
import CouponForm from "./coupon-form";

// cart page: table
const CartTable = ({
  cart,
  summary,
  couponProblem,
}: {
  cart?: Cart;
  summary: Omit<CartSummary, "couponProblem"> | null;
  couponProblem: string | null;
}) => {
  const router = useRouter();
  const t = useTranslations("Cart");
  const tp = useTranslations("Product");
  const locale = useLocale() as SiteLocale;
  const [isPending, startTransition] = useTransition();

  return (
    <>
      <h1 className="py-4 h2-bold">{t("title")}</h1>
      {!cart || cart.items.length === 0 ? (
        <div>
          {t("empty")} <Link href="/" className="link">{t("goShopping")}</Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-4 md:gap-5">
          <div className="overflow-x-auto md:col-span-3">
            {/* shadcn ui table */}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("item")}</TableHead>
                  <TableHead className="text-center">{t("quantity")}</TableHead>
                  <TableHead className="text-right">{t("price")}</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {cart.items.map((item) => (
                  <TableRow key={item.variantId}>
                    <TableCell>
                      <Link
                        href={`/product/${item.slug}`}
                        className="flex items-center"
                      >
                        <Image
                          src={item.image}
                          alt={item.name}
                          width={50}
                          height={50}
                        />
                        <span className="px-2">
                          {item.name}
                          {item.variant && <span className="block text-xs text-muted-foreground">{variantLabelFor(item.variant, locale)}</span>}
                        </span>
                      </Link>
                    </TableCell>

                    <TableCell className="flex-center gap-2">
                      <Button
                        disabled={isPending}
                        variant="outline"
                        type="button"
                        aria-label={tp("decrease")}
                        onClick={() =>
                          startTransition(async () => {
                            const response = await removeItemFromCart(
                              item.variantId,
                            );

                            if (!response.success) {
                              toast.error(
                                response.message || tp("removeFailed"),
                              );
                              return;
                            }
                            toast.success(response.message);
                          })
                        }
                      >
                        {isPending ? (
                          <Loader className="h-4 w-4 animate-spin" />
                        ) : (
                          <Minus className="h-4 w-4" />
                        )}
                      </Button>

                      <span>{item.quantity}</span>

                      <Button
                        disabled={isPending}
                        variant="outline"
                        type="button"
                        aria-label={tp("increase")}
                        onClick={() =>
                          startTransition(async () => {
                            const response = await addItemToCart({ variantId: item.variantId, quantity: 1 });

                            if (!response.success) {
                              toast.error(
                                response.message || tp("addFailed"),
                              );
                              return;
                            }

                            toast.success(response.message);
                          })
                        }
                      >
                        {isPending ? (
                          <Loader className="h-4 w-4 animate-spin" />
                        ) : (
                          <Plus className="h-4 w-4" />
                        )}
                      </Button>
                    </TableCell>

                    <TableCell className="text-right">{formatCurrency(item.price, locale)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* subtotal card */}
          <Card>
            <CardContent className="p-4 gap-4">
              <div className="pb-3 text-xl">
                {t("subtotal", { count: cart.items.reduce((a, c) => a + c.quantity, 0) })}{" "}
                <span className="font-bold">{formatCurrency(cart.itemsPrice, locale)}</span>
              </div>
              {summary && summary.couponApplied && Number(summary.discountPrice) > 0 && (
                <div className="flex justify-between pb-2 text-sm">
                  <span>{t("discount")}</span>
                  <span>−{formatCurrency(summary.discountPrice, locale)}</span>
                </div>
              )}
              {summary && (
                <p className="pb-3 text-sm text-muted-foreground">
                  {Number(summary.shippingPrice) === 0
                    ? t("freeShippingReached")
                    : t("freeShippingHint", {
                        amount: formatCurrency(
                          FREE_SHIPPING_MIN_PRICE - (Number(summary.itemsPrice) - Number(summary.discountPrice)),
                          locale,
                        ),
                      })}
                </p>
              )}
              <div className="pb-4">
                <CouponForm code={summary?.couponCode ?? null} problem={couponProblem} />
              </div>
              <Button
                className="w-full"
                disabled={isPending}
                onClick={() =>
                  startTransition(() => router.push("/shipping-address"))
                }
              >
                {isPending ? (
                  <Loader className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowRight className="w-4 h-4" />
                )}{" "}
                {t("checkout")}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
};

export default CartTable;
