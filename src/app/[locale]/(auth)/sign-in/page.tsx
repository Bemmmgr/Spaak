import { getTranslations } from "next-intl/server";
import { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import Logo from "@/components/shared/brand/logo";
import { APP_NAME } from "@/lib/constants";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import CredentialsSignForm from "./credentials-signin-form";

import { auth } from "@/auth";
import { redirect } from "next/navigation";

// signIn page
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth");
  return { title: t("signInTitle") };
}

const SignInPage = async (props: {
  searchParams: Promise<{
    callbackUrl: string;
  }>;
}) => {
  const { callbackUrl } = await props.searchParams;
  const session = await auth();
  const t = await getTranslations("Auth");

  // log in success, redirect to home page 038 - call back url redirect
  if (session) return redirect(callbackUrl || "/");

  return (
    <div className="w-full max-w-md mx-auto">
      <Card>
        <CardHeader className="space-y-4">
          <Link href="/" className="flex-center" aria-label={t("logo", { app: APP_NAME })}>
            <Logo className="text-4xl" wheelClassName="size-9" />
          </Link>

          <CardTitle className="text-center font-heading text-3xl font-bold">{t("signInTitle")}</CardTitle>
          <CardDescription className="text-center">
            {t("signInDescription")}
          </CardDescription>
          <CardContent className="space-y-4">
            <CredentialsSignForm />
          </CardContent>
        </CardHeader>
      </Card>
    </div>
  );
};

export default SignInPage;
