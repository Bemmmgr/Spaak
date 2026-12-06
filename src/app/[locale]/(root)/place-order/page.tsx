import { getLocale, getTranslations } from "next-intl/server";
import { variantLabelFor } from "@/lib/i18n/catalog-terms";
import type { SiteLocale } from "@/lib/utils";
import { Metadata } from "next";
import { redirectLocalized } from "@/i18n/server";
import { getMyCart } from "@/lib/actions/cart.actions";
import { getMyCheckoutDetails } from "@/lib/data/users";
import { getSessionUser } from "@/lib/auth-guard";
import { cartSummary } from "@/lib/data/cart-summary";
import { ShippingAddress } from "@/types";
import CheckoutSteps from "@/components/shared/checkout-steps";

import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ProductVisual, { categoryOfPhoto } from "@/components/shared/product/product-visual";
import PlaceOrderForm from "./place-order-form";
import { randomUUID } from "node:crypto";

// place order page
export async function generateMetadata() {
  const t = await getTranslations("Checkout");
  return { title: t("reviewTitle") };
}

const PlaceOrderPage = async () => {
  const cart = await getMyCart();
  const user = await getMyCheckoutDetails();

  if (!cart || cart.items.length === 0) return redirectLocalized("/cart");
  if (!user.address) return redirectLocalized("/shipping-address");
  if (!user.paymentMethod) return redirectLocalized("/payment-method");

  const userAddress = user.address as ShippingAddress;
  const viewer = await getSessionUser();
  const summary = await cartSummary(cart, viewer?.id);
  const ta = await getTranslations("Actions");
  const couponProblem = summary.couponProblem ? ta(summary.couponProblem.key, summary.couponProblem.values) : null;
  const t = await getTranslations("Checkout");
  const locale = (await getLocale()) as SiteLocale;
  const money = (amount: string | number) => formatCurrency(amount, locale);

  return (
    <>
      <CheckoutSteps current={3} />
      <h1 className="h2-bold py-4">{t("reviewTitle")}</h1>
      <div className="grid md:grid-cols-3 md:gap-5">
        <div className="md:col-span-2 overflow-x-auto space-y-4">
          <Card className="border py-0">
            <CardContent className="p-4 space-y-3">
              <h2 className="text-xl">{t("shippingTitle")}</h2>
              <p>{userAddress.fullName}</p>
              <p>
                {userAddress.streetAddress}, {userAddress.city}{" "}
                {userAddress.postalCode}, {userAddress.country}{" "}
              </p>
              <Button asChild variant="outline">
                <Link href="/shipping-address">{t("edit")}</Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border py-0">
            <CardContent className="p-4 space-y-3">
              <h2 className="text-xl">{t("paymentTitle")}</h2>
              <p>{t.has(`methods.${user.paymentMethod}`) ? t(`methods.${user.paymentMethod}`) : user.paymentMethod}</p>

              <Button asChild variant="outline">
                <Link href="/payment-method">{t("edit")}</Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border py-0">
            <CardContent className="p-4 space-y-3">
              <h2 className="text-xl">{t("items")}</h2>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("item")}</TableHead>
                    <TableHead className="w-32 text-center">{t("quantity")}</TableHead>
                    <TableHead className="w-32 text-right">{t("price")}</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {cart.items.map((item) => (
                    <TableRow key={item.variantId}>
                      <TableCell>
                        <Link
                          href={`/product/${item.slug}`}
                          className="flex items-center gap-4"
                        >
                          <ProductVisual
                            src={item.image}
                            alt=""
                            categorySlug={categoryOfPhoto(item.image)}
                            sizes="64px"
                            className="size-16 shrink-0 rounded-xl"
                            iconClassName="size-6"
                          />
                          <span>
                            {item.name}
                            {item.variant && <span className="block text-xs text-muted-foreground">{variantLabelFor(item.variant, locale)}</span>}
                          </span>
                        </Link>
                      </TableCell>

                      <TableCell className="text-center">
                        {item.quantity}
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
        </div>

        <div>
          <Card className="border py-0">
            <CardContent className="p-4 space-y-4">
              <h2 className="text-xl">{t("summary")}</h2>

              {/* The same totals the order will get, discount code included */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <div>{t("itemsPrice")}</div>
                  <div>{money(summary.itemsPrice)}</div>
                </div>

                {summary.couponApplied && Number(summary.discountPrice) > 0 && (
                  <div className="flex justify-between">
                    <div>{t("discount", { code: summary.couponCode ?? "" })}</div>
                    <div>−{money(summary.discountPrice)}</div>
                  </div>
                )}

                <div className="flex justify-between">
                  <div>{t("shippingPrice")}</div>
                  <div>{Number(summary.shippingPrice) === 0 ? t("free") : money(summary.shippingPrice)}</div>
                </div>

                <div className="flex justify-between font-bold">
                  <div>{t("totalPrice")}</div>
                  <div>{money(summary.totalPrice)}</div>
                </div>

                <div className="flex justify-between text-sm text-muted-foreground">
                  <div>{t("taxPrice")}</div>
                  <div>{money(summary.taxPrice)}</div>
                </div>
              </div>

              {couponProblem && (
                <p role="alert" className="text-sm text-destructive">
                  {couponProblem}{" "}
                  <Link href="/cart" className="underline">
                    {t("edit")}
                  </Link>
                </p>
              )}

              <PlaceOrderForm checkoutKey={randomUUID()} />
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
};

export default PlaceOrderPage;
