import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { organizations, organizationMembers, users } from "@/db/desktop-schema";
import { getDesktopDrizzle } from "@/lib/desktop/db";
import { isDesktopMode } from "@/lib/desktop/runtime";

export async function desktopSetupExists(): Promise<boolean> {
  if (!isDesktopMode()) return false;
  const user = await getDesktopDrizzle().db.select({ id: users.id }).from(users).limit(1);
  return user.length > 0;
}
export async function getDesktopCurrentUser() {
  if (!isDesktopMode()) return null;
  const session = await auth();
  if (!session?.user?.id) return null;
  const [user] = await getDesktopDrizzle().db
    .select()
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);
  return user?.isActive ? user : null;
}

export async function getDesktopUserOrganizations(userId: string) {
  return getDesktopDrizzle().db
    .select({
      id: organizations.id,
      nameAr: organizations.nameAr,
      nameEn: organizations.nameEn,
      role: organizationMembers.role,
    })
    .from(organizationMembers)
    .innerJoin(organizations, eq(organizations.id, organizationMembers.organizationId))
    .where(eq(organizationMembers.userId, userId));
}
