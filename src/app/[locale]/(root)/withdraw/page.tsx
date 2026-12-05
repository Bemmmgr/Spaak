import { getTranslations } from "next-intl/server";
import { getSessionUser } from "@/lib/auth-guard";
import { listMyWithdrawableOrders } from "@/lib/data/orders";
import { WITHDRAWAL_DAYS } from "@/lib/constants";
import WithdrawForm from "./withdraw-form";

export async function generateMetadata() {
  const t = await getTranslations("Withdraw");
  return { title: t("title") };
}

// The withdrawal function (herroepingsknop): reached from the footer on every
// page and from the order page. Signing in is not required.
const WithdrawPage = async (props: { searchParams: Promise<{ order?: string }> }) => {
  const { order: preselectedId } = await props.searchParams;
  const viewer = await getSessionUser();
  const ownOrders = viewer ? await listMyWithdrawableOrders() : [];
  const t = await getTranslations("Withdraw");

  return (
    <div className="mx-auto max-w-2xl space-y-4 py-6">
      <h1 className="h2-bold">{t("title")}</h1>
      <p className="text-muted-foreground">{t("intro", { days: WITHDRAWAL_DAYS })}</p>
      <WithdrawForm
        signedIn={Boolean(viewer)}
        ownOrders={ownOrders.map((order) => ({ ...order, createdAt: order.createdAt.toISOString() }))}
        preselectedId={preselectedId}
      />
    </div>
  );
};

export default WithdrawPage;
