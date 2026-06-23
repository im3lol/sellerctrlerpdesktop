"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auditLogs } from "@/db/desktop-schema";
import { getDesktopDrizzle } from "@/lib/desktop/db";
import { getDesktopActiveOrganization } from "@/lib/desktop/erp-data";
import { isDesktopMode } from "@/lib/desktop/runtime";
import { getDesktopCurrentUser } from "@/lib/desktop/session";
import { toScaledInteger } from "@/lib/desktop/scaled-number";

const decimal = z.coerce.number().finite();
const positiveDecimal = decimal.refine((value) => value > 0, "Quantity must be greater than zero");

const purchaseLineSchema = z.object({
  itemId: z.string().uuid(),
  quantity: positiveDecimal,
  unitPrice: decimal.min(0),
  shippingPerUnit: decimal.min(0).default(0),
  discountPerUnit: decimal.min(0).default(0),
  taxAmount: decimal.min(0).default(0),
});

const purchaseOrderSchema = z.object({
  supplierId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  orderDate: z.string().min(8),
  notes: z.string().optional(),
  lines: z.array(purchaseLineSchema).min(1),
});

const salesLineSchema = z.object({
  itemId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  quantity: positiveDecimal,
  unitPrice: decimal.min(0),
  discountAmount: decimal.min(0).default(0),
  taxAmount: decimal.min(0).default(0),
});

const salesOrderSchema = z.object({
  customerId: z.string().uuid(),
  orderDate: z.string().min(8),
  notes: z.string().optional(),
  lines: z.array(salesLineSchema).min(1),
});

type DbRow = Record<string, unknown>;

async function requireDesktopContext() {
  if (!isDesktopMode()) throw new Error("Desktop actions are only available in local desktop mode");
  const user = await getDesktopCurrentUser();
  if (!user) redirect("/desktop/login");
  const organization = await getDesktopActiveOrganization(user.id);
  if (!organization) throw new Error("No desktop organization is available");
  return { user, organization };
}

function nextDocumentNumber(key: string, organizationId: string) {
  const { sqlite } = getDesktopDrizzle();
  const year = new Date().getFullYear();
  const row = sqlite
    .prepare(`
      INSERT INTO document_sequences(id, organization_id, key, year, current_value, updated_at)
      VALUES (?, ?, ?, ?, 1, ?)
      ON CONFLICT(organization_id, key, year)
      DO UPDATE SET current_value = current_value + 1, updated_at = excluded.updated_at
      RETURNING current_value
    `)
    .get(randomUUID(), organizationId, key, year, Date.now()) as DbRow | undefined;
  const value = Number(row?.current_value ?? 1);
  return `${key}-${year}-${String(value).padStart(4, "0")}`;
}

function itemSnapshot(itemId: string, organizationId: string) {
  const { sqlite } = getDesktopDrizzle();
  const item = sqlite
    .prepare("SELECT id, code, sell_price FROM items WHERE id = ? AND organization_id = ? AND is_active = 1")
    .get(itemId, organizationId) as DbRow | undefined;
  if (!item) throw new Error("ITEM_NOT_FOUND");

  const codeRows = sqlite
    .prepare("SELECT code FROM item_codes WHERE item_id = ? AND organization_id = ? ORDER BY is_primary DESC, code")
    .all(itemId, organizationId) as DbRow[];

  return {
    code: String(item.code),
    sellPrice: Number(item.sell_price ?? 0),
    externalCodes: codeRows.map((row) => String(row.code)),
  };
}

function availableQuantity(itemId: string, warehouseId: string) {
  const { sqlite } = getDesktopDrizzle();
  const row = sqlite
    .prepare("SELECT quantity, avg_cost FROM item_balances WHERE item_id = ? AND warehouse_id = ?")
    .get(itemId, warehouseId) as DbRow | undefined;
  return {
    quantity: Number(row?.quantity ?? 0),
    avgCost: Number(row?.avg_cost ?? 0),
  };
}

function latestPurchasePrice(itemId: string, organizationId: string, fallback: number) {
  const { sqlite } = getDesktopDrizzle();
  const row = sqlite
    .prepare(`
      SELECT unit_price
      FROM desktop_purchase_order_lines
      WHERE item_id = ? AND organization_id = ?
      ORDER BY created_at DESC
      LIMIT 1
    `)
    .get(itemId, organizationId) as DbRow | undefined;
  return Number(row?.unit_price ?? fallback);
}

function latestSalesPrice(itemId: string, organizationId: string, fallback: number) {
  const { sqlite } = getDesktopDrizzle();
  const row = sqlite
    .prepare(`
      SELECT unit_price
      FROM desktop_sales_order_lines
      WHERE item_id = ? AND organization_id = ?
      ORDER BY created_at DESC
      LIMIT 1
    `)
    .get(itemId, organizationId) as DbRow | undefined;
  return Number(row?.unit_price ?? fallback);
}

export type DesktopDocumentActionState = { ok: boolean; error?: string };

export async function createDesktopPurchaseOrderAction(input: unknown): Promise<DesktopDocumentActionState> {
  const parsed = purchaseOrderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid purchase order" };

  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();
  const orderId = randomUUID();
  let number = "";

  try {
    sqlite.exec("BEGIN IMMEDIATE");
    number = nextDocumentNumber("PO", organization.id);

    const partner = sqlite
      .prepare("SELECT id FROM business_partners WHERE id = ? AND organization_id = ? AND type = 'SUPPLIER'")
      .get(parsed.data.supplierId, organization.id);
    const warehouse = sqlite
      .prepare("SELECT id FROM warehouses WHERE id = ? AND organization_id = ?")
      .get(parsed.data.warehouseId, organization.id);
    if (!partner || !warehouse) throw new Error("INVALID_MASTER_DATA");

    let subtotal = 0;
    let shippingTotal = 0;
    let discountTotal = 0;
    let taxTotal = 0;
    const lineRows = parsed.data.lines.map((line) => {
      const item = itemSnapshot(line.itemId, organization.id);
      const stock = availableQuantity(line.itemId, parsed.data.warehouseId);
      const quantity = toScaledInteger(line.quantity);
      const unitPrice = toScaledInteger(line.unitPrice);
      const shippingPerUnit = toScaledInteger(line.shippingPerUnit);
      const discountPerUnit = toScaledInteger(line.discountPerUnit);
      const taxAmount = toScaledInteger(line.taxAmount);
      const gross = Math.round(line.quantity * line.unitPrice * 10_000);
      const shipping = Math.round(line.quantity * line.shippingPerUnit * 10_000);
      const discount = Math.round(line.quantity * line.discountPerUnit * 10_000);
      const lineTotal = gross + shipping - discount + taxAmount;
      subtotal += gross;
      shippingTotal += shipping;
      discountTotal += discount;
      taxTotal += taxAmount;
      return {
        id: randomUUID(),
        item,
        quantity,
        availableQuantity: stock.quantity,
        lastPurchasePrice: latestPurchasePrice(line.itemId, organization.id, stock.avgCost),
        unitPrice,
        shippingPerUnit,
        discountPerUnit,
        taxAmount,
        lineTotal,
        itemId: line.itemId,
      };
    });

    const grandTotal = subtotal + shippingTotal - discountTotal + taxTotal;
    sqlite
      .prepare(`
        INSERT INTO desktop_purchase_orders(
          id, organization_id, number, supplier_id, warehouse_id, order_date, status, notes,
          subtotal, shipping_total, discount_total, tax_total, grand_total, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, 'DRAFT', ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        orderId,
        organization.id,
        number,
        parsed.data.supplierId,
        parsed.data.warehouseId,
        parsed.data.orderDate,
        parsed.data.notes ?? null,
        subtotal,
        shippingTotal,
        discountTotal,
        taxTotal,
        grandTotal,
        user.id,
      );

    const insertLine = sqlite.prepare(`
      INSERT INTO desktop_purchase_order_lines(
        id, purchase_order_id, organization_id, item_id, item_code, external_codes,
        quantity, available_quantity, last_purchase_price, unit_price, shipping_per_unit,
        discount_per_unit, tax_amount, line_total
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const line of lineRows) {
      insertLine.run(
        line.id,
        orderId,
        organization.id,
        line.itemId,
        line.item.code,
        JSON.stringify(line.item.externalCodes),
        line.quantity,
        line.availableQuantity,
        line.lastPurchasePrice,
        line.unitPrice,
        line.shippingPerUnit,
        line.discountPerUnit,
        line.taxAmount,
        line.lineTotal,
      );
    }
    sqlite.exec("COMMIT");
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not save purchase order" };
  }

  await db.insert(auditLogs).values({
    id: randomUUID(),
    organizationId: organization.id,
    userId: user.id,
    action: "CREATE",
    entityType: "DESKTOP_PURCHASE_ORDER",
    entityId: orderId,
    entityNumber: number,
    summary: "تم حفظ أمر شراء محلي كمسودة",
    metadata: { status: "DRAFT" },
  });
  revalidatePath("/desktop/erp/purchases/orders");
  redirect(`/desktop/erp/purchases/orders/${number}`);
}

export async function createDesktopSalesOrderAction(input: unknown): Promise<DesktopDocumentActionState> {
  const parsed = salesOrderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid sales order" };

  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();
  const orderId = randomUUID();
  let number = "";

  try {
    sqlite.exec("BEGIN IMMEDIATE");
    number = nextDocumentNumber("SO", organization.id);

    const partner = sqlite
      .prepare("SELECT id FROM business_partners WHERE id = ? AND organization_id = ? AND type = 'CUSTOMER'")
      .get(parsed.data.customerId, organization.id);
    if (!partner) throw new Error("INVALID_CUSTOMER");

    let subtotal = 0;
    let discountTotal = 0;
    let taxTotal = 0;
    const lineRows = parsed.data.lines.map((line) => {
      const item = itemSnapshot(line.itemId, organization.id);
      const stock = availableQuantity(line.itemId, line.warehouseId);
      const quantity = toScaledInteger(line.quantity);
      const unitPrice = toScaledInteger(line.unitPrice);
      const discountAmount = toScaledInteger(line.discountAmount);
      const taxAmount = toScaledInteger(line.taxAmount);
      const gross = Math.round(line.quantity * line.unitPrice * 10_000);
      const lineTotal = gross - discountAmount + taxAmount;
      subtotal += gross;
      discountTotal += discountAmount;
      taxTotal += taxAmount;
      return {
        id: randomUUID(),
        item,
        quantity,
        availableQuantity: stock.quantity,
        lastSalesPrice: latestSalesPrice(line.itemId, organization.id, item.sellPrice),
        unitPrice,
        discountAmount,
        taxAmount,
        lineTotal,
        itemId: line.itemId,
        warehouseId: line.warehouseId,
      };
    });

    const grandTotal = subtotal - discountTotal + taxTotal;
    sqlite
      .prepare(`
        INSERT INTO desktop_sales_orders(
          id, organization_id, number, customer_id, order_date, status, notes,
          subtotal, discount_total, tax_total, grand_total, created_by
        ) VALUES (?, ?, ?, ?, ?, 'DRAFT', ?, ?, ?, ?, ?, ?)
      `)
      .run(
        orderId,
        organization.id,
        number,
        parsed.data.customerId,
        parsed.data.orderDate,
        parsed.data.notes ?? null,
        subtotal,
        discountTotal,
        taxTotal,
        grandTotal,
        user.id,
      );

    const insertLine = sqlite.prepare(`
      INSERT INTO desktop_sales_order_lines(
        id, sales_order_id, organization_id, item_id, warehouse_id, item_code, external_codes,
        quantity, available_quantity, last_sales_price, unit_price, discount_amount, tax_amount, line_total
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const line of lineRows) {
      insertLine.run(
        line.id,
        orderId,
        organization.id,
        line.itemId,
        line.warehouseId,
        line.item.code,
        JSON.stringify(line.item.externalCodes),
        line.quantity,
        line.availableQuantity,
        line.lastSalesPrice,
        line.unitPrice,
        line.discountAmount,
        line.taxAmount,
        line.lineTotal,
      );
    }
    sqlite.exec("COMMIT");
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not save sales order" };
  }

  await db.insert(auditLogs).values({
    id: randomUUID(),
    organizationId: organization.id,
    userId: user.id,
    action: "CREATE",
    entityType: "DESKTOP_SALES_ORDER",
    entityId: orderId,
    entityNumber: number,
    summary: "تم حفظ أمر بيع محلي كمسودة",
    metadata: { status: "DRAFT" },
  });
  revalidatePath("/desktop/erp/sales/orders");
  redirect(`/desktop/erp/sales/orders/${number}`);
}

export async function confirmDesktopDocumentAction(input: { type: "purchase" | "sales"; number: string }) {
  const parsed = z.object({ type: z.enum(["purchase", "sales"]), number: z.string().min(3) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid document" };
  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();
  const table = parsed.data.type === "purchase" ? "desktop_purchase_orders" : "desktop_sales_orders";
  const entityType = parsed.data.type === "purchase" ? "DESKTOP_PURCHASE_ORDER" : "DESKTOP_SALES_ORDER";
  const row = sqlite
    .prepare(`SELECT id, status FROM ${table} WHERE organization_id = ? AND number = ?`)
    .get(organization.id, parsed.data.number) as DbRow | undefined;
  if (!row) return { ok: false, error: "Document not found" };
  if (row.status !== "DRAFT") return { ok: false, error: "Only draft documents can be confirmed" };

  sqlite
    .prepare(`UPDATE ${table} SET status = 'CONFIRMED', confirmed_at = ?, updated_at = ? WHERE id = ?`)
    .run(Date.now(), Date.now(), String(row.id));
  await db.insert(auditLogs).values({
    id: randomUUID(),
    organizationId: organization.id,
    userId: user.id,
    action: "CONFIRM",
    entityType,
    entityId: String(row.id),
    entityNumber: parsed.data.number,
    summary: "تم تأكيد المستند المحلي بدون ترحيل تلقائي",
    metadata: { status: "CONFIRMED" },
  });
  revalidatePath(`/desktop/erp/${parsed.data.type === "purchase" ? "purchases" : "sales"}/orders/${parsed.data.number}`);
  return { ok: true };
}
