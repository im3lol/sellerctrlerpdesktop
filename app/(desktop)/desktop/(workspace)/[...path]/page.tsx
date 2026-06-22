import Link from "next/link";
import { NAV } from "@/components/app-shell/nav-config";
import { Icon } from "@/components/icon";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export default async function DesktopModulePage({ params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const originalPath = `/${path.join("/")}`;
  const section = NAV.find(
    (candidate) =>
      candidate.headingHref === originalPath ||
      candidate.items.some((item) => item.href === originalPath),
  );
  const item = section?.items.find((candidate) => candidate.href === originalPath);
  const title = item?.label ?? section?.heading ?? (originalPath === "/profile" ? "الملف الشخصي" : originalPath === "/notifications" ? "الإشعارات" : "SellerCtrl Desktop");

  return (
    <div className="space-y-6">
      <PageHeader title={title} description={section?.heading ? `ضمن موديول ${section.heading}` : "مساحة محلية داخل تطبيق Desktop"}>
        <Badge variant="secondary" className="gap-2"><Icon name="HardDrive" className="size-4" />محلي</Badge>
      </PageHeader>

      <Card className="p-5">
        <div className="mb-4 flex items-center gap-3">
          <div className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
            <Icon name={item?.icon ?? section?.icon ?? "LayoutDashboard"} className="size-6" />
          </div>
          <div>
            <h2 className="font-semibold">{title}</h2>
            <p className="text-sm text-muted-foreground">واجهة Desktop بنفس هوية النظام، ومصدر البيانات المحلي قيد الربط بهذه الشاشة.</p>
          </div>
        </div>

        {section && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {section.items.map((entry) => (
              <Link key={entry.href} href={`/desktop${entry.href}`} className="flex items-center gap-3 rounded-xl border p-3 transition hover:border-primary/40 hover:bg-accent/40">
                <Icon name={entry.icon} className="size-5 text-primary" />
                <span className="font-medium">{entry.label}</span>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
