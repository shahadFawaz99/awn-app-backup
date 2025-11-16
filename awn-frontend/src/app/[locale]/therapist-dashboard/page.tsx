import { use } from "react";
import type { Locale } from "@/lib/i18n";
import DashboardTherapistsLayout from "@/components/DashboardTherapistsLayout";
import DashboardTherapists from "./DashboardTherapists";

export default function Page({ params }: { params: { locale: Locale } }) {
  const resolved = use(params as any) as { locale: Locale };
  const locale = resolved.locale;
  
  return (
    <DashboardTherapistsLayout locale={locale}>
      <DashboardTherapists locale={locale} />
    </DashboardTherapistsLayout>
  );
}
