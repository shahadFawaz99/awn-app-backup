import { use } from "react";
import TherapistForgotPasswordPage from "@/components/therapist-forgot-password";
import type { Locale } from "@/lib/i18n";

export default function Page({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const resolved = use(params) as { locale: Locale };
  const { locale } = resolved;

  return <TherapistForgotPasswordPage locale={locale} />;
}
