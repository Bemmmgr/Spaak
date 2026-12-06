import { getTranslations } from "next-intl/server";
import { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import Logo from "@/components/shared/brand/logo";
import { redirect } from "next/navigation";
import { APP_NAME } from "@/lib/constants";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { auth } from "@/auth";
import SignUpForm from "./sign-up-form";

// signIn page
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth");
  return { title: t("signUpTitle") };
}

const SignUpPage = async (props: {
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

          <CardTitle className="text-center font-heading text-3xl font-bold">{t("signUpTitle")}</CardTitle>
          <CardDescription className="text-center">
            {t("signUpDescription")}
          </CardDescription>
          <CardContent className="space-y-4">
            <SignUpForm />
          </CardContent>
        </CardHeader>
      </Card>
    </div>
  );
};

export default SignUpPage;
