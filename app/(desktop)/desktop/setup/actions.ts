"use server";

import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  auditLogs,
  businessPartners,
  currencies,
  itemBalances,
  itemCodes,
  itemCategories,
  items,
  organizationMembers,
  organizations,
  unitsOfMeasure,
  users,
  warehouses,
} from "@/db/desktop-schema";
import { getDesktopDrizzle } from "@/lib/desktop/db";
import { isDesktopMode } from "@/lib/desktop/runtime";
import { toScaledInteger } from "@/lib/desktop/scaled-number";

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
  const supplierId = randomUUID();
  const customerId = randomUUID();
  const uomId = randomUUID();
  const categoryId = randomUUID();
  const mainWarehouseId = randomUUID();
  const amazonWarehouseId = randomUUID();
  const noonWarehouseId = randomUUID();
  const firstItemId = randomUUID();
  const secondItemId = randomUUID();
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
      await transaction.insert(unitsOfMeasure).values({
        id: uomId,
        organizationId,
        code: "PCS",
        nameAr: "قطعة",
        nameEn: "Piece",
      });
      await transaction.insert(itemCategories).values({
        id: categoryId,
        organizationId,
        code: "GENERAL",
        nameAr: "منتجات عامة",
        nameEn: "General Products",
      });
      await transaction.insert(warehouses).values([
        {
          id: mainWarehouseId,
          organizationId,
          code: "MAIN",
          nameAr: "المستودع الرئيسي",
          nameEn: "Main Warehouse",
          type: "WAREHOUSE",
        },
        {
          id: amazonWarehouseId,
          organizationId,
          code: "AMAZON",
          nameAr: "مخزن أمازون",
          nameEn: "Amazon Warehouse",
          type: "WAREHOUSE",
        },
        {
          id: noonWarehouseId,
          organizationId,
          code: "NOON",
          nameAr: "مخزن نون",
          nameEn: "Noon Warehouse",
          type: "WAREHOUSE",
        },
      ]);
      await transaction.insert(businessPartners).values([
        {
          id: supplierId,
          organizationId,
          type: "SUPPLIER",
          code: "SUP-001",
          nameAr: "مورد تجريبي",
          nameEn: "Demo Supplier",
        },
        {
          id: customerId,
          organizationId,
          type: "CUSTOMER",
          code: "CUS-001",
          nameAr: "عميل تجريبي",
          nameEn: "Demo Customer",
        },
      ]);
      await transaction.insert(items).values([
        {
          id: firstItemId,
          organizationId,
          code: "SKU-1001",
          nameAr: "منتج تجريبي 1",
          nameEn: "Demo Item 1",
          categoryId,
          uomId,
          sellPrice: toScaledInteger(150),
          minStock: toScaledInteger(10),
        },
        {
          id: secondItemId,
          organizationId,
          code: "SKU-1002",
          nameAr: "منتج تجريبي 2",
          nameEn: "Demo Item 2",
          categoryId,
          uomId,
          sellPrice: toScaledInteger(230),
          minStock: toScaledInteger(5),
        },
      ]);
      await transaction.insert(itemCodes).values([
        {
          id: randomUUID(),
          itemId: firstItemId,
          organizationId,
          codeType: "BARCODE",
          code: "6221001001",
          normalizedCode: "6221001001",
          isPrimary: true,
        },
        {
          id: randomUUID(),
          itemId: firstItemId,
          organizationId,
          codeType: "AMAZON",
          code: "AMZ-SKU-1001",
          normalizedCode: "AMZ-SKU-1001",
        },
        {
          id: randomUUID(),
          itemId: secondItemId,
          organizationId,
          codeType: "NOON",
          code: "NOON-SKU-1002",
          normalizedCode: "NOON-SKU-1002",
          isPrimary: true,
        },
      ]);
      await transaction.insert(itemBalances).values([
        {
          id: randomUUID(),
          itemId: firstItemId,
          warehouseId: mainWarehouseId,
          quantity: toScaledInteger(40),
          avgCost: toScaledInteger(90),
        },
        {
          id: randomUUID(),
          itemId: firstItemId,
          warehouseId: amazonWarehouseId,
          quantity: toScaledInteger(12),
          avgCost: toScaledInteger(92),
        },
        {
          id: randomUUID(),
          itemId: secondItemId,
          warehouseId: noonWarehouseId,
          quantity: toScaledInteger(18),
          avgCost: toScaledInteger(160),
        },
      ]);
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
