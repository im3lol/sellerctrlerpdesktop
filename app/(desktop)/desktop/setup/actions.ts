"use server";

import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  auditLogs,
  currencies,
  organizationMembers,
  organizations,
  users,
} from "@/db/desktop-schema";
import { getDesktopDrizzle } from "@/lib/desktop/db";
import { isDesktopMode } from "@/lib/desktop/runtime";

const setupSchema = z
  .object({
    companyName: z.string().trim().min(2, "اسم الشركة مطلوب"),
    adminName: z.string().trim().min(2, "اسم المدير مطلوب"),
    username: z.string().trim().min(3, "اسم المستخدم يجب ألا يقل عن 3 أحرف").regex(/^[a-zA-Z0-9._-]+$/, "اسم المستخدم يقبل الحروف الإنجليزية والأرقام فقط"),
    email: z.string().trim().toLowerCase().email("البريد الإلكتروني غير صحيح"),
    password: z.string().min(8, "كلمة المرور يجب ألا تقل عن 8 أحرف"),
    passwordConfirm: z.string(),
  })
  .refine((value) => value.password === value.passwordConfirm, {
    message: "تأكيد كلمة المرور غير مطابق",
    path: ["passwordConfirm"],
  });

export type DesktopSetupState = { error?: string };

export async function initializeDesktopAction(
  _previous: DesktopSetupState,
  formData: FormData,
): Promise<DesktopSetupState> {
  if (!isDesktopMode()) return { error: "إعداد Desktop غير متاح في نسخة الويب" };

  const parsed = setupSchema.safeParse({
    companyName: formData.get("companyName"),
    adminName: formData.get("adminName"),
    username: formData.get("username"),
    email: formData.get("email"),
    password: formData.get("password"),
    passwordConfirm: formData.get("passwordConfirm"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "راجع البيانات" };

  const { db } = getDesktopDrizzle();
  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(users);
  if (Number(count) > 0) redirect("/desktop/login");

  const userId = randomUUID();
  const organizationId = randomUUID();
  const currencyId = randomUUID();
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  try {
    await db.transaction(async (transaction) => {
      const [{ currentCount }] = await transaction.select({ currentCount: sql<number>`count(*)` }).from(users);
      if (Number(currentCount) > 0) throw new Error("DESKTOP_ALREADY_INITIALIZED");

      await transaction.insert(users).values({
        id: userId,
        name: parsed.data.adminName,
        email: parsed.data.email,
        username: parsed.data.username.toLowerCase(),
        passwordHash,
        role: "system_admin",
        title: "مدير النظام",
      });
      await transaction.insert(organizations).values({
        id: organizationId,
        nameAr: parsed.data.companyName,
        nameEn: parsed.data.companyName,
        slug: `desktop-${organizationId.slice(0, 8)}`,
      });
      await transaction.insert(organizationMembers).values({
        id: randomUUID(),
        organizationId,
        userId,
        role: "admin",
      });
      await transaction.insert(currencies).values({
        id: currencyId,
        organizationId,
        code: "EGP",
        nameAr: "الجنيه المصري",
        nameEn: "Egyptian Pound",
        symbol: "ج.م",
        isBase: true,
      });
      await transaction.update(organizations).set({ baseCurrencyId: currencyId }).where(eq(organizations.id, organizationId));
      await transaction.insert(auditLogs).values({
        id: randomUUID(),
        organizationId,
        userId,
        action: "CREATE",
        entityType: "DESKTOP_SETUP",
        entityId: organizationId,
        summary: "تهيئة قاعدة Desktop وإنشاء أول شركة ومدير",
        metadata: { source: "desktop-onboarding" },
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message === "DESKTOP_ALREADY_INITIALIZED") {
      redirect("/desktop/login");
    }
    return { error: "تعذر إتمام الإعداد المحلي. لم يتم حفظ بيانات جزئية." };
  }

  redirect("/desktop/login?setup=complete");
}
