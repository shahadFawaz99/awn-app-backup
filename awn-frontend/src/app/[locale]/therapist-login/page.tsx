import { use } from 'react';
import TherapistLoginPage from '@/components/therapist-login';
import type { Locale } from '@/lib/i18n';
export default function Page({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const resolved = use(params) as { locale: Locale };
  const locale = resolved.locale;

  return <TherapistLoginPage locale={locale} />;
}