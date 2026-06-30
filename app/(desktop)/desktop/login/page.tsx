export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { desktopSetupExists } from "@/lib/desktop/session";
import { isDesktopMode } from "@/lib/desktop/runtime";
import { isActivated } from "@/lib/desktop/activation";
import { DesktopLoginForm } from "./login-form";

export default async function DesktopLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ setup?: string }>;
}) {
  if (!isDesktopMode()) redirect("/login");
  if (!(await isActivated())) redirect("/desktop/activate");
  if (!(await desktopSetupExists())) redirect("/desktop/setup");
  const { setup } = await searchParams;

  return (
    <AuthShell
      heading="SellerCtrl يعمل محليًا"
      text="ادخل إلى شركتك وإدارة الحسابات والمخزون والمشتريات والمبيعات من نفس الجهاز."
      points={["دون Docker أو PostgreSQL", "قاعدة SQLite محمية بمعاملات", "نفس هوية وتجربة SellerCtrl"]}
    >
      <DesktopLoginForm setupComplete={setup === "complete"} />
    </AuthShell>
  );
}
