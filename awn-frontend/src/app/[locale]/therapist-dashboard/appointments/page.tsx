import { use } from "react";
import type { Locale } from "@/lib/i18n";
import DashboardTherapistsLayout from "@/components/DashboardTherapistsLayout";
import Apptherapist from "./Apptherapist";

export default function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = use(params);  // ← هذا هو الصح في Next.js 15

  return (
    <DashboardTherapistsLayout locale={locale}>
      <Apptherapist locale={locale} />
    </DashboardTherapistsLayout>
 );
  }