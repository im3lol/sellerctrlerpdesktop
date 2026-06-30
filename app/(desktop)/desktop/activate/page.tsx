export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { isDesktopMode } from "@/lib/desktop/runtime";
import { isActivated } from "@/lib/desktop/activation";
import { ActivateForm } from "./activate-form";

export default async function ActivatePage() {
  if (!isDesktopMode()) redirect("/login");
  if (await isActivated()) redirect("/desktop/setup");

  return (
    <AuthShell
      heading="تفعيل SellerCtrl"
      text="أدخل كود التفعيل الذي حصلت عليه من فريق SellerCtrl لتشغيل النظام."
      points={["تحقّق فوري بدون إنترنت", "كود دائم لا يحتاج تجديد", "بيانات محمية على جهازك"]}
    >
      <ActivateForm />
    </AuthShell>
  );
}
