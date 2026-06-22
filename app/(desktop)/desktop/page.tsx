import { Building2, Database, HardDrive, LogOut, ShieldCheck } from "lucide-react";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { desktopSetupExists, getDesktopCurrentUser, getDesktopUserOrganizations } from "@/lib/desktop/session";
import { isDesktopMode } from "@/lib/desktop/runtime";
import { desktopSignOutAction } from "./actions";

export default async function DesktopHomePage() {
  if (!isDesktopMode()) redirect("/dashboard");
  if (!(await desktopSetupExists())) redirect("/desktop/setup");
  const user = await getDesktopCurrentUser();
  if (!user) redirect("/desktop/login");
  const organizations = await getDesktopUserOrganizations(user.id);

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Logo className="text-3xl text-primary" />
          <div className="flex items-center gap-3">
            <div className="text-end">
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="text-xs text-muted-foreground">{user.email}</p>
            </div>
            <form action={desktopSignOutAction}>
              <Button type="submit" variant="outline" size="sm"><LogOut className="size-4" />خروج</Button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">لوحة SellerCtrl Desktop</h1>
            <p className="mt-1 text-sm text-muted-foreground">أول مسار فعلي يعمل بالكامل على قاعدة SQLite المحلية.</p>
          </div>
          <Badge className="gap-2 bg-green-600"><ShieldCheck className="size-4" />Local mode آمن</Badge>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Database className="size-5 text-primary" />قاعدة البيانات</CardTitle></CardHeader>
            <CardContent><p className="font-semibold">SQLite محلية</p><p className="text-sm text-muted-foreground">WAL + Foreign Keys + Migrations</p></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Building2 className="size-5 text-primary" />الشركات</CardTitle></CardHeader>
            <CardContent><p className="text-2xl font-bold">{organizations.length}</p><p className="text-sm text-muted-foreground">شركة متاحة لهذا المستخدم</p></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><HardDrive className="size-5 text-primary" />التخزين</CardTitle></CardHeader>
            <CardContent><p className="font-semibold">على هذا الجهاز</p><p className="text-sm text-muted-foreground">لا يوجد اتصال بقاعدة المشروع الأصلي</p></CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader><CardTitle>الشركات المحلية</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {organizations.map((organization) => (
              <div key={organization.id} className="flex items-center justify-between rounded-xl border p-4">
                <div><p className="font-semibold">{organization.nameAr}</p><p className="text-sm text-muted-foreground">{organization.nameEn}</p></div>
                <Badge variant="secondary">{organization.role}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
