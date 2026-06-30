export const dynamic = "force-dynamic";

import Link from "next/link";
import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { auditLogs, organizations, users } from "@/db/desktop-schema";
import { NAV } from "@/components/app-shell/nav-config";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/icon";
import { getDesktopDrizzle } from "@/lib/desktop/db";
import { getDesktopCurrentUser } from "@/lib/desktop/session";

export default async function DesktopDashboardPage() {
  await connection();
  const user = await getDesktopCurrentUser();
  const { db } = getDesktopDrizzle();
  const [[userCount], [organizationCount], [auditCount]] = await Promise.all([
    db.select({ value: sql<number>`count(*)` }).from(users),
    db.select({ value: sql<number>`count(*)` }).from(organizations),
    db.select({ value: sql<number>`count(*)` }).from(auditLogs),
  ]);
  const modules = NAV.filter((section) => section.heading);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`أهلا، ${user?.name.split(" ")[0] ?? "مدير النظام"}`}
        description="نفس مساحة SellerCtrl الكاملة، تعمل الآن داخل تطبيق Desktop بقاعدة محلية."
      >
        <Badge className="gap-2 bg-success text-white">
          <Icon name="ShieldCheck" className="size-4" />
          Local mode
        </Badge>
      </PageHeader>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="الشركات" value={Number(organizationCount?.value ?? 0)} icon="Building2" tone="blue" />
        <StatCard label="المستخدمون" value={Number(userCount?.value ?? 0)} icon="Users" tone="purple" />
        <StatCard label="الموديولات" value={modules.length} icon="Boxes" tone="green" />
        <StatCard label="سجل التدقيق" value={Number(auditCount?.value ?? 0)} icon="ShieldCheck" tone="yellow" />
      </div>

      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">مكونات النظام</h2>
            <p className="text-sm text-muted-foreground">التنقل الكامل بنفس ترتيب نسخة الويب.</p>
          </div>
          <Badge variant="secondary">SQLite محلية</Badge>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {modules.map((section) => {
            const destination = section.headingHref ?? section.items[0]?.href ?? "/dashboard";
            return (
              <Link
                key={section.heading}
                href={`/desktop${destination}`}
                className="flex items-center gap-3 rounded-xl border bg-background p-4 transition hover:border-primary/40 hover:shadow-sm"
              >
                <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Icon name={section.icon ?? "Box"} className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{section.heading}</p>
                  <p className="text-xs text-muted-foreground">{section.items.length} شاشة</p>
                </div>
                <Icon name="ChevronLeft" className="ms-auto size-4 text-muted-foreground" />
              </Link>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
