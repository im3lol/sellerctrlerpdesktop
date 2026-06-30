export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { desktopSetupExists } from "@/lib/desktop/session";
import { isDesktopMode } from "@/lib/desktop/runtime";
import { isActivated } from "@/lib/desktop/activation";
import { DesktopSetupForm } from "./setup-form";

export default async function DesktopSetupPage() {
  if (!isDesktopMode()) redirect("/login");
  if (!(await isActivated())) redirect("/desktop/activate");
  if (await desktopSetupExists()) redirect("/desktop/login");

  return (
    <AuthShell
      heading="بياناتك على جهازك"
      text="نسخة SellerCtrl المحلية تعمل دون PostgreSQL أو Docker، وتحتفظ ببيانات ERP داخل قاعدة SQLite معزولة."
      points={["تخزين محلي بالكامل", "نسخ احتياطي قابل للاسترجاع", "صلاحيات وشركات متعددة داخل الجهاز"]}
    >
      <DesktopSetupForm />
    </AuthShell>
  );
}
