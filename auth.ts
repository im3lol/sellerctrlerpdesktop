import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { eq, or, sql } from "drizzle-orm";
import { authConfig } from "./auth.config";
import { isDesktopMode } from "@/lib/desktop/runtime";
import { isErpLegacyHash, verifyErpPassword } from "@/lib/erp/password";

type AuthUserRecord = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: string;
  avatarUrl: string | null;
  isActive: boolean;
};

async function findDesktopUser(identifier: string): Promise<AuthUserRecord | null> {
  const [{ users }, { getDesktopDrizzle }] = await Promise.all([
    import("@/db/desktop-schema"),
    import("@/lib/desktop/db"),
  ]);
  const [user] = await getDesktopDrizzle().db
    .select()
    .from(users)
    .where(or(eq(users.email, identifier), eq(users.username, identifier)))
    .limit(1);
  return user ?? null;
}

async function findWebUser(identifier: string): Promise<AuthUserRecord | null> {
  const [{ db }, { users }] = await Promise.all([import("@/lib/db"), import("@/db/schema")]);
  let [user] = await db.select().from(users).where(eq(users.email, identifier)).limit(1);
  if (!user) {
    try {
      [user] = await db
        .select()
        .from(users)
        .where(eq(sql`lower(${users.username})`, identifier))
        .limit(1);
    } catch {
      return null;
    }
  }
  return user ?? null;
}

async function updatePasswordHash(userId: string, passwordHash: string): Promise<void> {
  if (isDesktopMode()) {
    const [{ users }, { getDesktopDrizzle }] = await Promise.all([
      import("@/db/desktop-schema"),
      import("@/lib/desktop/db"),
    ]);
    await getDesktopDrizzle().db.update(users).set({ passwordHash }).where(eq(users.id, userId));
    return;
  }

  const [{ db }, { users }] = await Promise.all([import("@/lib/db"), import("@/db/schema")]);
  await db.update(users).set({ passwordHash }).where(eq(users.id, userId));
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "البريد الإلكتروني أو اسم المستخدم", type: "text" },
        password: { label: "كلمة المرور", type: "password" },
      },
      async authorize(credentials) {
        const identifier = String(credentials?.email ?? "").toLowerCase().trim();
        const password = String(credentials?.password ?? "");
        if (!identifier || !password) return null;

        const user = isDesktopMode() ? await findDesktopUser(identifier) : await findWebUser(identifier);
        if (!user || !user.isActive) return null;

        let validPassword = false;
        if (user.passwordHash.startsWith("$2")) {
          validPassword = await bcrypt.compare(password, user.passwordHash);
        } else if (isErpLegacyHash(user.passwordHash)) {
          validPassword = await verifyErpPassword(password, user.passwordHash);
          if (validPassword) {
            await updatePasswordHash(user.id, await bcrypt.hash(password, 10));
          }
        }
        if (!validPassword) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          image: user.avatarUrl ?? undefined,
        };
      },
    }),
  ],
});
