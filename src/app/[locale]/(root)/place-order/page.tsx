import { Metadata } from "next";
import { redirectLocalized } from "@/i18n/server";
import { getMyCart } from "@/lib/actions/cart.actions";
import { getMyCheckoutDetails } from "@/lib/data/users";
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
import Image from "next/image";
import PlaceOrderForm from "./place-order-form";

// place order page
export const metadata: Metadata = {
  title: "Place Order",
};

const PlaceOrderPage = async () => {
  const cart = await getMyCart();
  const user = await getMyCheckoutDetails();

  if (!cart || cart.items.length === 0) return redirectLocalized("/cart");
  if (!user.address) return redirectLocalized("/shipping-address");
  if (!user.paymentMethod) return redirectLocalized("/payment-method");

  const userAddress = user.address as ShippingAddress;

  // get session user userId
  return (
    <>
      <CheckoutSteps current={3} />
      <h1 className="py-4 text-2xl">Place Order</h1>
      <div className="grid md:grid-cols-3 md:gap-5">
        <div className="md:col-span-2 overflow-x-auto space-y-4">
          <Card className="border py-0">
            <CardContent className="p-4 space-y-3">
              <h2 className="text-xl">Shipping Address</h2>
              <p>{userAddress.fullName}</p>
              <p>
                {userAddress.streetAddress}, {userAddress.city}{" "}
                {userAddress.postalCode}, {userAddress.country}{" "}
              </p>
              <Button asChild variant="outline">
                <Link href="/shipping-address">Edit</Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border py-0">
            <CardContent className="p-4 space-y-3">
              <h2 className="text-xl">Payment Method</h2>
              <p>{user.paymentMethod}</p>

              <Button asChild variant="outline">
                <Link href="/payment-method">Edit</Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border py-0">
            <CardContent className="p-4 space-y-3">
              <h2 className="text-xl">Order Items</h2>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead className="w-32 text-center">Quantity</TableHead>
                    <TableHead className="w-32 text-right">Price</TableHead>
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
                          <Image
                            src={item.image}
                            alt={item.name}
                            width={64}
                            height={64}
                            className="rounded object-cover"
                          />
                          <span>
                            {item.name}
                            {item.variant && <span className="block text-xs text-muted-foreground">{item.variant}</span>}
                          </span>
                        </Link>
                      </TableCell>

                      <TableCell className="text-center">
                        {item.quantity}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(item.price)}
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
              <h2 className="text-xl">Order Summary</h2>

              <div className="space-y-2">
                <div className="flex justify-between">
                  <div>Items</div>
                  <div>{formatCurrency(cart.itemsPrice)}</div>
                </div>

                <div className="flex justify-between">
                  <div>Tax</div>
                  <div>{formatCurrency(cart.taxPrice)}</div>
                </div>

                <div className="flex justify-between">
                  <div>Shipping</div>
                  <div>{formatCurrency(cart.shippingPrice)}</div>
                </div>

                <div className="flex justify-between font-bold">
                  <div>Total</div>
                  <div>{formatCurrency(cart.totalPrice)}</div>
                </div>
              </div>

              <PlaceOrderForm />
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
};

export default PlaceOrderPage;
