export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Sidebar } from "@/components/app-shell/sidebar";
import { Topbar } from "@/components/app-shell/topbar";
import { desktopSetupExists, getDesktopCurrentUser, getDesktopUserOrganizations } from "@/lib/desktop/session";
import { isDesktopMode } from "@/lib/desktop/runtime";
import { isActivated, getActiveModules } from "@/lib/desktop/activation";
import type { AttendanceSnapshot } from "@/lib/attendance";
import type { Role } from "@/lib/rbac";

const localAttendance: AttendanceSnapshot = {
  attendanceId: null,
  status: "out",
  clockInAt: null,
  breakSeconds: 0,
  currentBreakStart: null,
};

export default async function DesktopWorkspaceLayout({ children }: { children: React.ReactNode }) {
  await connection();
  if (!isDesktopMode()) redirect("/dashboard");
  if (!(await isActivated())) redirect("/desktop/activate");
  if (!(await desktopSetupExists())) redirect("/desktop/setup");

  const user = await getDesktopCurrentUser();
  if (!user) redirect("/desktop/login");
  const [organizations, activeModules] = await Promise.all([
    getDesktopUserOrganizations(user.id),
    getActiveModules(),
  ]);

  return (
    <div className="flex h-screen overflow-hidden bg-muted/30">
      {/* Sidebar extends into the title bar overlay area — same navy color blends with native controls */}
      <Sidebar role={user.role as Role} desktopMode activeModules={activeModules.length ? activeModules : null} />
      {/* Push content below title bar overlay (env var = 0 in dev, 40px in packaged) */}
      <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden" style={{ paddingTop: "env(titlebar-area-height, 0px)" }}>
        <Topbar
          user={{
            name: user.name,
            email: user.email,
            role: user.role as Role,
            title: user.title,
            avatarUrl: user.avatarUrl,
          }}
          unreadCount={0}
          attendance={localAttendance}
          orgs={organizations.map((organization) => ({ id: organization.id, nameAr: organization.nameAr }))}
          activeOrgId={organizations[0]?.id ?? null}
          desktopMode
        />
        <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
