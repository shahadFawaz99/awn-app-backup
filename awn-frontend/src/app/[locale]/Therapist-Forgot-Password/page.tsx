 import { use } from 'react';
 import type { Locale } from '@/lib/i18n';
 import TherapistForgotPasswordPage from '@/components/therapist-forgot-password';

export default function Page({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  // unwrap params with use() — must assert the type
  const resolved = use(params) as { locale: Locale };
  const { locale } = resolved;

  return <TherapistForgotPasswordPage locale={locale} />;
}
