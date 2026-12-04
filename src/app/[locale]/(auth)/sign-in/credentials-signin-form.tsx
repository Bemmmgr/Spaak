"use client";

import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signInDefaultValue } from "@/lib/constants";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { signInwithCredentials } from "@/lib/actions/user.actions";
import { useSearchParams } from "next/navigation";

const SignInButton = () => {
  const { pending } = useFormStatus();
  const t = useTranslations("Auth");

  return (
    <Button disabled={pending} className="w-full" variant="default">
      {pending ? t("signingIn") : t("signIn")}
    </Button>
  );
};

// Credentials Sign In form
const CredentialsSignForm = () => {
  const t = useTranslations("Auth");
  const [data, action] = useActionState(signInwithCredentials, {
    success: false,
    message: "",
  });

  // call back url redirect
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";

  return (
    <form action={action}>
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <div className="space-y-6">
        <div>
          <Label htmlFor="email">{t("email")}</Label>
          <Input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            defaultValue={signInDefaultValue.email}
          />
        </div>

        <div>
          <Label htmlFor="password">{t("password")}</Label>
          <Input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            defaultValue={signInDefaultValue.password}
          />
        </div>

        <div>
          <SignInButton />
        </div>

        {data && !data.success && (
          <div className="text-center text-destructive">{data.message}</div>
        )}

        <div className="text-sm text-center text-muted-foreground">
          {t("noAccount")}{" "}
          <Link
            href={`/sign-up?callbackUrl=${encodeURIComponent(callbackUrl)}`}
            target="_self"
            className="link"
          >
            {t("signUpLink")}
          </Link>
        </div>
      </div>
    </form>
  );
};

export default CredentialsSignForm;
