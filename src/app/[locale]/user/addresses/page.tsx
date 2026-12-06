import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { listMyAddresses } from "@/lib/data/addresses";
import AddressBook from "./address-book";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Account");
  return { title: t("addresses") };
}

const AddressesPage = async () => {
  const addresses = await listMyAddresses();
  const t = await getTranslations("Account");

  return (
    <div className="space-y-4">
      <h2 className="h2-bold">{t("addresses")}</h2>
      <AddressBook addresses={addresses} />
    </div>
  );
};

export default AddressesPage;
