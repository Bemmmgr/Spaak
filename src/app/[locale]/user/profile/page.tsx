import { getTranslations } from "next-intl/server";
import { Metadata } from "next";
import { auth } from "@/auth";
import { SessionProvider } from "next-auth/react";
import ProfileForm from "./profile-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Account");
  return { title: t("profile") };
}

const Profile = async () => {
  const session = await auth();
  const t = await getTranslations("Account");

  return (
    <SessionProvider session={session}>
      <div className="max-w-md max-auto space-y-4">
        <h1 className="h2-bold">{t("profile")}</h1>
        <ProfileForm />
      </div>
    </SessionProvider>
  );
};

export default Profile;
