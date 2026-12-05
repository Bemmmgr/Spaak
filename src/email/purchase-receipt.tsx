import type { Order } from "@/types";
import { formatCurrency } from "@/lib/utils";
import {
  Body,
  Column,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Preview,
  Row,
  Section,
  Tailwind,
  Text,
} from "@react-email/components";

const previewOrderItems = [
  {
    name: "AXA Greenline 50",
    orderId: "123",
    productId: "123",
    variantId: "v-123",
    variant: "",
    vatRate: 21,
    sku: "AXA-GL50",
    slug: "axa-greenline-50",
    qty: 1,
    image: "/images/categories/lights.jpg",
    price: "59.99",
  },
  {
    name: "Schwalbe Marathon Plus",
    orderId: "123",
    productId: "456",
    variantId: "v-456",
    variant: "40-622 / Black-Reflex",
    vatRate: 21,
    sku: "SCH-MPLUS-40622-BR",
    slug: "schwalbe-marathon-plus",
    qty: 1,
    image: "/images/categories/tyres-tubes.jpg",
    price: "85.99",
  },
];


const serverUrl =
  process.env.NEXT_PUBLIC_SERVER_URL || process.env.SERVER_URL || "http://localhost:3000";

const getImageUrl = (image: string) => {
  if (image.startsWith("http")) return image;

  return image.startsWith("/") ? `${serverUrl}${image}` : `${serverUrl}/${image}`;
};

PurchaseReceiptEmail.PreviewProps = {
  order: {
    id: "preview-order-id",
    orderNumber: "SPK-7KQ4M2XD",
    userId: "123",
    user: {
      name: "John Doe",
      email: "test@test.com",
    },
    paymentMethod: "Stripe",
    shippingAddress: {
      fullName: "John Doe",
      streetAddress: "123 Main st",
      city: "New York",
      postalCode: "10001",
      country: "US",
    },
    createdAt: new Date(),
    totalPrice: "170.58",
    taxPrice: "14.60",
    shippingPrice: "10.00",
    itemsPrice: "145.98",
    discountPrice: "0.00",
    couponCode: null,
    orderItems: previewOrderItems,
    status: "PAID",
    expiresAt: null,
    paidAt: new Date(),
    carrier: null,
    trackingNumber: null,
    shippedAt: null,
    deliveredAt: null,
    cancelledAt: null,
    cancelReason: null,
    paymentResult: {
      id: "123",
      status: "succeeded",
      pricePaid: "100",
      email_address: "test@test.com",
    },
  },
} satisfies OrderInformationProps;

const dateFormatter = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

type OrderInformationProps = {
  order: Order;
};

export default function PurchaseReceiptEmail({ order }: { order: Order }) {
  return (
    <Html>
      <Preview>View order receipt</Preview>
      <Tailwind>
        <Head />
        <Body className="font-sans bg-white">
          <Container className="max-w-xl">
            <Heading>Purchase Receipt</Heading>
            <Section>
              <Row>
                <Column>
                  <Text className="mb-0 mr-4 text-gray-500 whitespace-nowrap text-nowrap">
                    Order number
                  </Text>
                  <Text className="mt-0 mr-4">{order.orderNumber}</Text>
                </Column>
                <Column>
                  <Text className="mb-0 mr-4 text-gray-500 whitespace-nowrap text-nowrap">
                    Purchase Date
                  </Text>
                  <Text className="mt-0 mr-4">
                    {dateFormatter.format(order.createdAt)}
                  </Text>
                </Column>
                <Column>
                  <Text className="mb-0 mr-4 text-gray-500 whitespace-nowrap text-nowrap">
                    Price Paid
                  </Text>
                  <Text className="mt-0 mr-4">
                    {formatCurrency(order.totalPrice)}
                  </Text>
                </Column>
              </Row>
            </Section>

            <Section className="border border-solid border-gray-500 rounded-lg p-4 md:p-6 my-4">
              {order.orderItems.map((item) => (
                <Row key={item.variantId} className="mt-8">
                  <Column width="96" className="align-top">
                    <Img
                      width="80"
                      height="80"
                      alt={item.name}
                      className="rounded"
                      src={getImageUrl(item.image)}
                      style={{
                        display: "block",
                        objectFit: "cover",
                      }}
                    />
                  </Column>
                  <Column className="align-top">
                    {item.name}
                    {item.variant ? ` (${item.variant})` : ""} x {item.qty}
                  </Column>
                  <Column align="right" className="align-top">
                    {formatCurrency(item.price)}
                  </Column>
                </Row>
              ))}
              {[
                { name: "Items", price: order.itemsPrice },
                ...(Number(order.discountPrice) > 0
                  ? [{ name: `Discount (${order.couponCode})`, price: `-${order.discountPrice}` }]
                  : []),
                { name: "Shipping", price: order.shippingPrice },
                { name: "Total", price: order.totalPrice },
                { name: "Including VAT", price: order.taxPrice },
              ].map(({ name, price }) => (
                <Row key={name} className="py-1">
                  <Column align="right">{name}: </Column>
                  <Column align="right" width={70} className="align-top">
                    <Text className="m-0">{formatCurrency(price)}</Text>
                  </Column>
                </Row>
              ))}
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
}
