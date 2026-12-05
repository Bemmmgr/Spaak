import { createTranslator } from "next-intl";
import { Body, Container, Head, Heading, Html, Preview, Section, Tailwind, Text } from "@react-email/components";
import en from "../../messages/en.json";
import nl from "../../messages/nl.json";
import { formatCurrency, formatDateTime, type SiteLocale } from "@/lib/utils";
import { RETURN_ADDRESS, WITHDRAWAL_DAYS } from "@/lib/constants";

export type WithdrawalEmailProps = {
  locale: SiteLocale;
  name: string;
  number: string;
  orderNumber: string;
  requestedAt: Date;
  items: { name: string; variant: string; qty: number }[];
  total: string;
  // True when goods were shipped and must come back before the refund
  needsReturn: boolean;
};

// The acknowledgement of a withdrawal on a durable medium, sent as soon as it
// is declared. It repeats what was declared and when, and what happens next.
export default function WithdrawalConfirmationEmail(props: WithdrawalEmailProps) {
  const t = createTranslator({ locale: props.locale, messages: props.locale === "nl" ? nl : en, namespace: "WithdrawalEmail" });
  const when = formatDateTime(props.requestedAt, props.locale).dateTime;

  return (
    <Html lang={props.locale}>
      <Preview>{t("preview", { number: props.number })}</Preview>
      <Tailwind>
        <Head />
        <Body className="bg-white font-sans">
          <Container className="max-w-xl">
            <Heading>{t("heading")}</Heading>
            <Text>{t("greeting", { name: props.name })}</Text>
            <Text>{t("received", { order: props.orderNumber, date: when })}</Text>
            <Section className="rounded-lg border border-solid border-gray-300 p-4">
              <Text className="m-0 font-bold">{t("reference", { number: props.number })}</Text>
              {props.items.map((item) => (
                <Text key={`${item.name}-${item.variant}`} className="my-1">
                  {item.qty} × {item.name}
                  {item.variant ? ` (${item.variant})` : ""}
                </Text>
              ))}
              <Text className="m-0">{t("refundAmount", { amount: formatCurrency(props.total, props.locale) })}</Text>
            </Section>
            {props.needsReturn ? (
              <>
                <Text>{t("returnSteps", { days: WITHDRAWAL_DAYS, number: props.number })}</Text>
                <Text className="font-bold">{RETURN_ADDRESS}</Text>
                <Text>{t("returnCosts")}</Text>
                <Text>{t("refundAfterReturn", { days: WITHDRAWAL_DAYS })}</Text>
              </>
            ) : (
              <Text>{t("refundNow")}</Text>
            )}
            <Text className="text-gray-500">{t("keep")}</Text>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
}

WithdrawalConfirmationEmail.PreviewProps = {
  locale: "nl",
  name: "Anna Jansen",
  number: "RET-4KQ7M2XD",
  orderNumber: "SPK-7KQ4M2XD",
  requestedAt: new Date(),
  items: [{ name: "Schwalbe Marathon Plus", variant: "40-622 / Black-Reflex", qty: 1 }],
  total: "42.95",
  needsReturn: true,
} satisfies WithdrawalEmailProps;
