"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { auditLogs, businessPartners, desktopAccounts, items, itemCodes, warehouses } from "@/db/desktop-schema";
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

const salesDeliveryLineSchema = z.object({
  salesOrderLineId: z.string().uuid(),
  deliveredQuantity: positiveDecimal,
});

const salesDeliverySchema = z.object({
  salesOrderId: z.string().uuid(),
  deliveryDate: z.string().min(8),
  notes: z.string().optional(),
  lines: z.array(salesDeliveryLineSchema).min(1),
});

const salesInvoiceLineSchema = z.object({
  salesDeliveryLineId: z.string().uuid(),
  quantity: positiveDecimal,
  unitPrice: decimal.min(0),
  discountAmount: decimal.min(0).default(0),
  taxAmount: decimal.min(0).default(0),
});

const salesInvoiceSchema = z.object({
  salesDeliveryId: z.string().uuid(),
  invoiceDate: z.string().min(8),
  customerInvoiceReference: z.string().optional(),
  notes: z.string().optional(),
  lines: z.array(salesInvoiceLineSchema).min(1),
});

const purchaseReceiptLineSchema = z.object({
  purchaseOrderLineId: z.string().uuid(),
  receivedQuantity: positiveDecimal,
});

const purchaseReceiptSchema = z.object({
  purchaseOrderId: z.string().uuid(),
  receiptDate: z.string().min(8),
  notes: z.string().optional(),
  lines: z.array(purchaseReceiptLineSchema).min(1),
});

const purchaseInvoiceLineSchema = z.object({
  purchaseReceiptLineId: z.string().uuid(),
  quantity: positiveDecimal,
  unitPrice: decimal.min(0),
  discountAmount: decimal.min(0).default(0),
  taxAmount: decimal.min(0).default(0),
});

const purchaseInvoiceSchema = z.object({
  purchaseReceiptId: z.string().uuid(),
  invoiceDate: z.string().min(8),
  supplierInvoiceNumber: z.string().optional(),
  notes: z.string().optional(),
  lines: z.array(purchaseInvoiceLineSchema).min(1),
});

const supplierPaymentSchema = z.object({
  purchaseInvoiceId: z.string().uuid(),
  paymentDate: z.string().min(8),
  method: z.enum(["CASH", "BANK", "CARD", "WALLET", "OTHER"]),
  reference: z.string().optional(),
  notes: z.string().optional(),
  amount: positiveDecimal,
});

const purchaseReturnLineSchema = z.object({
  purchaseInvoiceLineId: z.string().uuid(),
  returnQuantity: positiveDecimal,
  discountAmount: decimal.min(0).default(0),
  taxAmount: decimal.min(0).default(0),
});

const purchaseReturnSchema = z.object({
  purchaseInvoiceId: z.string().uuid(),
  returnDate: z.string().min(8),
  reason: z.string().optional(),
  notes: z.string().optional(),
  lines: z.array(purchaseReturnLineSchema).min(1),
});

const customerReceiptSchema = z.object({
  salesInvoiceId: z.string().uuid(),
  receiptDate: z.string().min(8),
  method: z.enum(["CASH", "BANK", "CARD", "WALLET", "OTHER"]),
  reference: z.string().optional(),
  notes: z.string().optional(),
  amount: positiveDecimal,
});

const salesReturnLineSchema = z.object({
  salesInvoiceLineId: z.string().uuid(),
  returnQuantity: positiveDecimal,
  discountAmount: decimal.min(0).default(0),
  taxAmount: decimal.min(0).default(0),
});

const salesReturnSchema = z.object({
  salesInvoiceId: z.string().uuid(),
  returnDate: z.string().min(8),
  reason: z.string().optional(),
  notes: z.string().optional(),
  lines: z.array(salesReturnLineSchema).min(1),
});

const stockTransferLineSchema = z.object({
  itemId: z.string().uuid(),
  fromWarehouseId: z.string().uuid(),
  toWarehouseId: z.string().uuid(),
  quantity: positiveDecimal,
});

const stockTransferSchema = z.object({
  transferDate: z.string().min(8),
  notes: z.string().optional(),
  lines: z.array(stockTransferLineSchema).min(1),
});

const stockAdjustmentLineSchema = z.object({
  itemId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  mode: z.enum(["set", "delta"]).default("delta"),
  value: decimal,
  unitCost: decimal.min(0).optional(),
});

const stockAdjustmentSchema = z.object({
  adjustmentDate: z.string().min(8),
  reason: z.string().min(1),
  notes: z.string().optional(),
  lines: z.array(stockAdjustmentLineSchema).min(1),
});

const journalEntryLineSchema = z.object({
  accountId: z.string().uuid(),
  description: z.string().optional(),
  debit: decimal.min(0).default(0),
  credit: decimal.min(0).default(0),
}).refine((line) => (line.debit > 0 && line.credit === 0) || (line.credit > 0 && line.debit === 0), "Line must have either debit or credit");

const journalEntrySchema = z.object({
  entryDate: z.string().min(8),
  memo: z.string().optional(),
  lines: z.array(journalEntryLineSchema).min(2),
});

const accountSchema = z.object({
  code: z.string().trim().min(2).max(32),
  nameAr: z.string().trim().min(2).max(120),
  type: z.enum(["ASSET", "LIABILITY", "EQUITY", "REVENUE", "EXPENSE"]),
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

function scaledLineValue(quantity: number, unitCost: number) {
  return Math.round((quantity * unitCost) / 10_000);
}

export type DesktopDocumentActionState = { ok: boolean; error?: string };
type DesktopConfirmInternalState = DesktopDocumentActionState & {
  entityId?: string;
  invoiceId?: string;
  paymentStatus?: string;
};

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

export async function createDesktopStockTransferAction(input: unknown): Promise<DesktopDocumentActionState> {
  const parsed = stockTransferSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid stock transfer" };

  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();
  const transferId = randomUUID();
  let number = "";

  try {
    sqlite.exec("BEGIN IMMEDIATE");
    number = nextDocumentNumber("TR", organization.id);

    let totalQuantity = 0;
    let totalValue = 0;
    const lineRows = parsed.data.lines.map((line) => {
      if (line.fromWarehouseId === line.toWarehouseId) throw new Error("TRANSFER_WAREHOUSES_MUST_DIFFER");
      const sourceWarehouse = sqlite
        .prepare("SELECT id FROM warehouses WHERE id = ? AND organization_id = ? AND is_active = 1")
        .get(line.fromWarehouseId, organization.id);
      const destinationWarehouse = sqlite
        .prepare("SELECT id FROM warehouses WHERE id = ? AND organization_id = ? AND is_active = 1")
        .get(line.toWarehouseId, organization.id);
      if (!sourceWarehouse || !destinationWarehouse) throw new Error("INVALID_WAREHOUSE");

      const item = itemSnapshot(line.itemId, organization.id);
      const stock = availableQuantity(line.itemId, line.fromWarehouseId);
      const quantity = toScaledInteger(line.quantity);
      const lineValue = scaledLineValue(quantity, stock.avgCost);
      totalQuantity += quantity;
      totalValue += lineValue;
      return {
        id: randomUUID(),
        itemId: line.itemId,
        fromWarehouseId: line.fromWarehouseId,
        toWarehouseId: line.toWarehouseId,
        item,
        quantity,
        availableQuantity: stock.quantity,
        unitCost: stock.avgCost,
        lineValue,
      };
    });

    sqlite
      .prepare(`
        INSERT INTO desktop_stock_transfers(
          id, organization_id, number, transfer_date, status, notes,
          total_quantity, total_value, created_by
        ) VALUES (?, ?, ?, ?, 'DRAFT', ?, ?, ?, ?)
      `)
      .run(
        transferId,
        organization.id,
        number,
        parsed.data.transferDate,
        parsed.data.notes ?? null,
        totalQuantity,
        totalValue,
        user.id,
      );

    const insertLine = sqlite.prepare(`
      INSERT INTO desktop_stock_transfer_lines(
        id, stock_transfer_id, organization_id, item_id, from_warehouse_id, to_warehouse_id,
        item_code, external_codes, quantity, available_quantity, unit_cost, line_value
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const line of lineRows) {
      insertLine.run(
        line.id,
        transferId,
        organization.id,
        line.itemId,
        line.fromWarehouseId,
        line.toWarehouseId,
        line.item.code,
        JSON.stringify(line.item.externalCodes),
        line.quantity,
        line.availableQuantity,
        line.unitCost,
        line.lineValue,
      );
    }
    sqlite.exec("COMMIT");
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not save stock transfer" };
  }

  await db.insert(auditLogs).values({
    id: randomUUID(),
    organizationId: organization.id,
    userId: user.id,
    action: "CREATE",
    entityType: "DESKTOP_STOCK_TRANSFER",
    entityId: transferId,
    entityNumber: number,
    summary: "تم حفظ تحويل مخزني محلي كمسودة",
    metadata: { status: "DRAFT" },
  });
  revalidatePath("/desktop/erp/inventory/transfers");
  redirect(`/desktop/erp/inventory/transfers/${number}`);
}

export async function createDesktopStockAdjustmentAction(input: unknown): Promise<DesktopDocumentActionState> {
  const parsed = stockAdjustmentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid stock adjustment" };

  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();
  const adjustmentId = randomUUID();
  let number = "";

  try {
    sqlite.exec("BEGIN IMMEDIATE");
    number = nextDocumentNumber("AJ", organization.id);

    let totalValue = 0;
    const lineRows = parsed.data.lines.map((line) => {
      const warehouse = sqlite
        .prepare("SELECT id FROM warehouses WHERE id = ? AND organization_id = ? AND is_active = 1")
        .get(line.warehouseId, organization.id);
      if (!warehouse) throw new Error("INVALID_WAREHOUSE");

      const item = itemSnapshot(line.itemId, organization.id);
      const stock = availableQuantity(line.itemId, line.warehouseId);
      const enteredValue = toScaledInteger(line.value);
      const deltaQuantity = line.mode === "set" ? enteredValue - stock.quantity : enteredValue;
      if (deltaQuantity < 0 && Math.abs(deltaQuantity) > stock.quantity) throw new Error("INSUFFICIENT_STOCK");
      const unitCost = toScaledInteger(line.unitCost ?? 0) || stock.avgCost;
      const lineValue = scaledLineValue(Math.abs(deltaQuantity), unitCost);
      totalValue += lineValue;
      return {
        id: randomUUID(),
        itemId: line.itemId,
        warehouseId: line.warehouseId,
        item,
        mode: line.mode,
        enteredValue,
        availableQuantity: stock.quantity,
        deltaQuantity,
        unitCost,
        lineValue,
      };
    });
    if (!lineRows.some((line) => line.deltaQuantity !== 0)) throw new Error("NO_ADJUSTMENT_DELTA");

    sqlite
      .prepare(`
        INSERT INTO desktop_stock_adjustments(
          id, organization_id, number, adjustment_date, status, reason, notes,
          total_value, created_by
        ) VALUES (?, ?, ?, ?, 'DRAFT', ?, ?, ?, ?)
      `)
      .run(
        adjustmentId,
        organization.id,
        number,
        parsed.data.adjustmentDate,
        parsed.data.reason,
        parsed.data.notes ?? null,
        totalValue,
        user.id,
      );

    const insertLine = sqlite.prepare(`
      INSERT INTO desktop_stock_adjustment_lines(
        id, stock_adjustment_id, organization_id, item_id, warehouse_id,
        item_code, external_codes, mode, entered_value, available_quantity,
        delta_quantity, unit_cost, line_value
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const line of lineRows) {
      insertLine.run(
        line.id,
        adjustmentId,
        organization.id,
        line.itemId,
        line.warehouseId,
        line.item.code,
        JSON.stringify(line.item.externalCodes),
        line.mode,
        line.enteredValue,
        line.availableQuantity,
        line.deltaQuantity,
        line.unitCost,
        line.lineValue,
      );
    }
    sqlite.exec("COMMIT");
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not save stock adjustment" };
  }

  await db.insert(auditLogs).values({
    id: randomUUID(),
    organizationId: organization.id,
    userId: user.id,
    action: "CREATE",
    entityType: "DESKTOP_STOCK_ADJUSTMENT",
    entityId: adjustmentId,
    entityNumber: number,
    summary: "تم حفظ تسوية مخزون محلية كمسودة",
    metadata: { status: "DRAFT", reason: parsed.data.reason },
  });
  revalidatePath("/desktop/erp/inventory/adjustments");
  redirect(`/desktop/erp/inventory/adjustments/${number}`);
}

export async function createDesktopPurchaseReceiptAction(input: unknown): Promise<DesktopDocumentActionState> {
  const parsed = purchaseReceiptSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid purchase receipt" };

  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();
  const receiptId = randomUUID();
  let number = "";

  try {
    sqlite.exec("BEGIN IMMEDIATE");
    number = nextDocumentNumber("PR", organization.id);

    const order = sqlite
      .prepare(`
        SELECT id, supplier_id, warehouse_id, status
        FROM desktop_purchase_orders
        WHERE id = ? AND organization_id = ?
      `)
      .get(parsed.data.purchaseOrderId, organization.id) as DbRow | undefined;
    if (!order) throw new Error("PURCHASE_ORDER_NOT_FOUND");
    if (order.status !== "CONFIRMED") throw new Error("PURCHASE_ORDER_MUST_BE_CONFIRMED");

    let totalQuantity = 0;
    let totalValue = 0;
    const lineRows = parsed.data.lines.map((line) => {
      const orderLine = sqlite
        .prepare(`
          SELECT id, item_id, item_code, external_codes, quantity, unit_price
          FROM desktop_purchase_order_lines
          WHERE id = ? AND purchase_order_id = ? AND organization_id = ?
        `)
        .get(line.purchaseOrderLineId, parsed.data.purchaseOrderId, organization.id) as DbRow | undefined;
      if (!orderLine) throw new Error("PURCHASE_ORDER_LINE_NOT_FOUND");

      const received = sqlite
        .prepare(`
          SELECT COALESCE(SUM(prl.received_quantity), 0) AS quantity
          FROM desktop_purchase_receipt_lines prl
          INNER JOIN desktop_purchase_receipts pr ON pr.id = prl.purchase_receipt_id
          WHERE prl.purchase_order_line_id = ? AND pr.status = 'CONFIRMED'
        `)
        .get(line.purchaseOrderLineId) as DbRow | undefined;
      const orderedQuantity = Number(orderLine.quantity);
      const previouslyReceivedQuantity = Number(received?.quantity ?? 0);
      const receivedQuantity = toScaledInteger(line.receivedQuantity);
      if (receivedQuantity > orderedQuantity - previouslyReceivedQuantity) throw new Error("RECEIPT_EXCEEDS_REMAINING_QUANTITY");

      const stock = availableQuantity(String(orderLine.item_id), String(order.warehouse_id));
      const unitCost = Number(orderLine.unit_price ?? 0);
      const lineValue = scaledLineValue(receivedQuantity, unitCost);
      totalQuantity += receivedQuantity;
      totalValue += lineValue;

      return {
        id: randomUUID(),
        purchaseOrderLineId: line.purchaseOrderLineId,
        itemId: String(orderLine.item_id),
        warehouseId: String(order.warehouse_id),
        itemCode: String(orderLine.item_code),
        externalCodes: String(orderLine.external_codes ?? "[]"),
        orderedQuantity,
        previouslyReceivedQuantity,
        receivedQuantity,
        availableQuantity: stock.quantity,
        unitCost,
        lineValue,
      };
    });

    sqlite
      .prepare(`
        INSERT INTO desktop_purchase_receipts(
          id, organization_id, number, purchase_order_id, supplier_id, warehouse_id, receipt_date,
          status, notes, total_quantity, total_value, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'DRAFT', ?, ?, ?, ?)
      `)
      .run(
        receiptId,
        organization.id,
        number,
        parsed.data.purchaseOrderId,
        String(order.supplier_id),
        String(order.warehouse_id),
        parsed.data.receiptDate,
        parsed.data.notes ?? null,
        totalQuantity,
        totalValue,
        user.id,
      );

    const insertLine = sqlite.prepare(`
      INSERT INTO desktop_purchase_receipt_lines(
        id, purchase_receipt_id, purchase_order_line_id, organization_id, item_id, warehouse_id,
        item_code, external_codes, ordered_quantity, previously_received_quantity, received_quantity,
        available_quantity, unit_cost, line_value
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const line of lineRows) {
      insertLine.run(
        line.id,
        receiptId,
        line.purchaseOrderLineId,
        organization.id,
        line.itemId,
        line.warehouseId,
        line.itemCode,
        line.externalCodes,
        line.orderedQuantity,
        line.previouslyReceivedQuantity,
        line.receivedQuantity,
        line.availableQuantity,
        line.unitCost,
        line.lineValue,
      );
    }
    sqlite.exec("COMMIT");
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not save purchase receipt" };
  }

  await db.insert(auditLogs).values({
    id: randomUUID(),
    organizationId: organization.id,
    userId: user.id,
    action: "CREATE",
    entityType: "DESKTOP_PURCHASE_RECEIPT",
    entityId: receiptId,
    entityNumber: number,
    summary: "تم حفظ استلام شراء محلي كمسودة",
    metadata: { status: "DRAFT" },
  });
  revalidatePath("/desktop/erp/purchases/receipts");
  redirect(`/desktop/erp/purchases/receipts/${number}`);
}

export async function createDesktopPurchaseInvoiceAction(input: unknown): Promise<DesktopDocumentActionState> {
  const parsed = purchaseInvoiceSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid purchase invoice" };

  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();
  const invoiceId = randomUUID();
  let number = "";

  try {
    sqlite.exec("BEGIN IMMEDIATE");
    number = nextDocumentNumber("PI", organization.id);

    const receipt = sqlite
      .prepare(`
        SELECT id, purchase_order_id, supplier_id, status
        FROM desktop_purchase_receipts
        WHERE id = ? AND organization_id = ?
      `)
      .get(parsed.data.purchaseReceiptId, organization.id) as DbRow | undefined;
    if (!receipt) throw new Error("PURCHASE_RECEIPT_NOT_FOUND");
    if (receipt.status !== "CONFIRMED") throw new Error("PURCHASE_RECEIPT_MUST_BE_CONFIRMED");

    const existingInvoice = sqlite
      .prepare(`
        SELECT id
        FROM desktop_purchase_invoices
        WHERE purchase_receipt_id = ? AND organization_id = ? AND status != 'CANCELLED'
        LIMIT 1
      `)
      .get(parsed.data.purchaseReceiptId, organization.id);
    if (existingInvoice) throw new Error("PURCHASE_RECEIPT_ALREADY_INVOICED");

    let subtotal = 0;
    let discountTotal = 0;
    let taxTotal = 0;
    const lineRows = parsed.data.lines.map((line) => {
      const receiptLine = sqlite
        .prepare(`
          SELECT id, item_id, item_code, external_codes, received_quantity
          FROM desktop_purchase_receipt_lines
          WHERE id = ? AND purchase_receipt_id = ? AND organization_id = ?
        `)
        .get(line.purchaseReceiptLineId, parsed.data.purchaseReceiptId, organization.id) as DbRow | undefined;
      if (!receiptLine) throw new Error("PURCHASE_RECEIPT_LINE_NOT_FOUND");

      const quantity = toScaledInteger(line.quantity);
      if (quantity > Number(receiptLine.received_quantity ?? 0)) throw new Error("INVOICE_EXCEEDS_RECEIVED_QUANTITY");
      const unitPrice = toScaledInteger(line.unitPrice);
      const discountAmount = toScaledInteger(line.discountAmount);
      const taxAmount = toScaledInteger(line.taxAmount);
      const gross = scaledLineValue(quantity, unitPrice);
      const lineTotal = gross - discountAmount + taxAmount;
      subtotal += gross;
      discountTotal += discountAmount;
      taxTotal += taxAmount;
      return {
        id: randomUUID(),
        purchaseReceiptLineId: line.purchaseReceiptLineId,
        itemId: String(receiptLine.item_id),
        itemCode: String(receiptLine.item_code),
        externalCodes: String(receiptLine.external_codes ?? "[]"),
        quantity,
        unitPrice,
        discountAmount,
        taxAmount,
        lineTotal,
      };
    });

    const grandTotal = subtotal - discountTotal + taxTotal;
    sqlite
      .prepare(`
        INSERT INTO desktop_purchase_invoices(
          id, organization_id, number, purchase_receipt_id, purchase_order_id, supplier_id,
          invoice_date, status, payment_status, supplier_invoice_number, notes,
          subtotal, discount_total, tax_total, grand_total, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'DRAFT', 'UNPAID', ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        invoiceId,
        organization.id,
        number,
        parsed.data.purchaseReceiptId,
        String(receipt.purchase_order_id),
        String(receipt.supplier_id),
        parsed.data.invoiceDate,
        parsed.data.supplierInvoiceNumber?.trim() || null,
        parsed.data.notes ?? null,
        subtotal,
        discountTotal,
        taxTotal,
        grandTotal,
        user.id,
      );

    const insertLine = sqlite.prepare(`
      INSERT INTO desktop_purchase_invoice_lines(
        id, purchase_invoice_id, purchase_receipt_line_id, organization_id, item_id,
        item_code, external_codes, quantity, unit_price, discount_amount, tax_amount, line_total
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const line of lineRows) {
      insertLine.run(
        line.id,
        invoiceId,
        line.purchaseReceiptLineId,
        organization.id,
        line.itemId,
        line.itemCode,
        line.externalCodes,
        line.quantity,
        line.unitPrice,
        line.discountAmount,
        line.taxAmount,
        line.lineTotal,
      );
    }
    sqlite.exec("COMMIT");
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not save purchase invoice" };
  }

  await db.insert(auditLogs).values({
    id: randomUUID(),
    organizationId: organization.id,
    userId: user.id,
    action: "CREATE",
    entityType: "DESKTOP_PURCHASE_INVOICE",
    entityId: invoiceId,
    entityNumber: number,
    summary: "تم حفظ فاتورة شراء محلية كمسودة",
    metadata: { status: "DRAFT", paymentStatus: "UNPAID" },
  });
  revalidatePath("/desktop/erp/purchases/invoices");
  redirect(`/desktop/erp/purchases/invoices/${number}`);
}

function confirmedPaidAmount(purchaseInvoiceId: string, organizationId: string) {
  const { sqlite } = getDesktopDrizzle();
  const row = sqlite
    .prepare(`
      SELECT COALESCE(SUM(amount), 0) AS amount
      FROM desktop_supplier_payments
      WHERE purchase_invoice_id = ? AND organization_id = ? AND status = 'CONFIRMED'
    `)
    .get(purchaseInvoiceId, organizationId) as DbRow | undefined;
  return Number(row?.amount ?? 0);
}

function nonCancelledPurchaseReturnQuantity(purchaseInvoiceLineId: string, organizationId: string) {
  const { sqlite } = getDesktopDrizzle();
  const row = sqlite
    .prepare(`
      SELECT COALESCE(SUM(prl.return_quantity), 0) AS quantity
      FROM desktop_purchase_return_lines prl
      INNER JOIN desktop_purchase_returns pr ON pr.id = prl.purchase_return_id
      WHERE prl.purchase_invoice_line_id = ? AND pr.organization_id = ? AND pr.status != 'CANCELLED'
    `)
    .get(purchaseInvoiceLineId, organizationId) as DbRow | undefined;
  return Number(row?.quantity ?? 0);
}

function confirmedReceivedAmount(salesInvoiceId: string, organizationId: string) {
  const { sqlite } = getDesktopDrizzle();
  const row = sqlite
    .prepare(`
      SELECT COALESCE(SUM(amount), 0) AS amount
      FROM desktop_customer_receipts
      WHERE sales_invoice_id = ? AND organization_id = ? AND status = 'CONFIRMED'
    `)
    .get(salesInvoiceId, organizationId) as DbRow | undefined;
  return Number(row?.amount ?? 0);
}

function nonCancelledSalesReturnQuantity(salesInvoiceLineId: string, organizationId: string) {
  const { sqlite } = getDesktopDrizzle();
  const row = sqlite
    .prepare(`
      SELECT COALESCE(SUM(srl.return_quantity), 0) AS quantity
      FROM desktop_sales_return_lines srl
      INNER JOIN desktop_sales_returns sr ON sr.id = srl.sales_return_id
      WHERE srl.sales_invoice_line_id = ? AND sr.organization_id = ? AND sr.status != 'CANCELLED'
    `)
    .get(salesInvoiceLineId, organizationId) as DbRow | undefined;
  return Number(row?.quantity ?? 0);
}

export async function createDesktopSupplierPaymentAction(input: unknown): Promise<DesktopDocumentActionState> {
  const parsed = supplierPaymentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid supplier payment" };

  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();
  const paymentId = randomUUID();
  let number = "";

  try {
    sqlite.exec("BEGIN IMMEDIATE");
    number = nextDocumentNumber("SP", organization.id);

    const invoice = sqlite
      .prepare(`
        SELECT id, supplier_id, status, payment_status, grand_total
        FROM desktop_purchase_invoices
        WHERE id = ? AND organization_id = ?
      `)
      .get(parsed.data.purchaseInvoiceId, organization.id) as DbRow | undefined;
    if (!invoice) throw new Error("PURCHASE_INVOICE_NOT_FOUND");
    if (invoice.status !== "CONFIRMED") throw new Error("PURCHASE_INVOICE_MUST_BE_CONFIRMED");
    if (invoice.payment_status === "PAID") throw new Error("PURCHASE_INVOICE_ALREADY_PAID");

    const invoiceTotal = Number(invoice.grand_total ?? 0);
    const previouslyPaid = confirmedPaidAmount(parsed.data.purchaseInvoiceId, organization.id);
    const amount = toScaledInteger(parsed.data.amount);
    if (amount > invoiceTotal - previouslyPaid) throw new Error("PAYMENT_EXCEEDS_REMAINING_AMOUNT");

    sqlite
      .prepare(`
        INSERT INTO desktop_supplier_payments(
          id, organization_id, number, purchase_invoice_id, supplier_id, payment_date, status,
          method, reference, notes, invoice_total, previously_paid, amount, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, 'DRAFT', ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        paymentId,
        organization.id,
        number,
        parsed.data.purchaseInvoiceId,
        String(invoice.supplier_id),
        parsed.data.paymentDate,
        parsed.data.method,
        parsed.data.reference?.trim() || null,
        parsed.data.notes ?? null,
        invoiceTotal,
        previouslyPaid,
        amount,
        user.id,
      );
    sqlite.exec("COMMIT");
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not save supplier payment" };
  }

  await db.insert(auditLogs).values({
    id: randomUUID(),
    organizationId: organization.id,
    userId: user.id,
    action: "CREATE",
    entityType: "DESKTOP_SUPPLIER_PAYMENT",
    entityId: paymentId,
    entityNumber: number,
    summary: "تم حفظ سند دفع مورد محلي كمسودة",
    metadata: { status: "DRAFT" },
  });
  revalidatePath("/desktop/erp/purchases/payments");
  redirect(`/desktop/erp/purchases/payments/${number}`);
}

export async function createDesktopPurchaseReturnAction(input: unknown): Promise<DesktopDocumentActionState> {
  const parsed = purchaseReturnSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid purchase return" };
  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();
  const returnId = randomUUID();
  let number = "";

  try {
    sqlite.exec("BEGIN IMMEDIATE");
    number = nextDocumentNumber("PRTN", organization.id);
    const invoice = sqlite
      .prepare("SELECT id, purchase_receipt_id, supplier_id, status FROM desktop_purchase_invoices WHERE id = ? AND organization_id = ?")
      .get(parsed.data.purchaseInvoiceId, organization.id) as DbRow | undefined;
    if (!invoice) throw new Error("PURCHASE_INVOICE_NOT_FOUND");
    if (invoice.status !== "CONFIRMED") throw new Error("PURCHASE_INVOICE_MUST_BE_CONFIRMED");

    let subtotal = 0;
    let discountTotal = 0;
    let taxTotal = 0;
    let stockValue = 0;
    const lineRows = parsed.data.lines.map((line) => {
      const invoiceLine = sqlite
        .prepare(`
          SELECT pil.id, pil.purchase_receipt_line_id, pil.item_id, prl.warehouse_id, pil.item_code,
            pil.external_codes, pil.quantity, pil.unit_price, prl.unit_cost
          FROM desktop_purchase_invoice_lines pil
          INNER JOIN desktop_purchase_receipt_lines prl ON prl.id = pil.purchase_receipt_line_id
          WHERE pil.id = ? AND pil.purchase_invoice_id = ? AND pil.organization_id = ?
        `)
        .get(line.purchaseInvoiceLineId, parsed.data.purchaseInvoiceId, organization.id) as DbRow | undefined;
      if (!invoiceLine) throw new Error("PURCHASE_INVOICE_LINE_NOT_FOUND");
      const returnQuantity = toScaledInteger(line.returnQuantity);
      const previouslyReturnedQuantity = nonCancelledPurchaseReturnQuantity(line.purchaseInvoiceLineId, organization.id);
      const invoicedQuantity = Number(invoiceLine.quantity ?? 0);
      if (returnQuantity > invoicedQuantity - previouslyReturnedQuantity) throw new Error("RETURN_EXCEEDS_INVOICED_QUANTITY");
      const stock = availableQuantity(String(invoiceLine.item_id), String(invoiceLine.warehouse_id));
      if (returnQuantity > stock.quantity) throw new Error("INSUFFICIENT_STOCK");
      const unitPrice = Number(invoiceLine.unit_price ?? 0);
      const unitCost = Number(invoiceLine.unit_cost ?? unitPrice);
      const discountAmount = toScaledInteger(line.discountAmount);
      const taxAmount = toScaledInteger(line.taxAmount);
      const gross = scaledLineValue(returnQuantity, unitPrice);
      const lineTotal = gross - discountAmount + taxAmount;
      const lineStockValue = scaledLineValue(returnQuantity, unitCost);
      subtotal += gross;
      discountTotal += discountAmount;
      taxTotal += taxAmount;
      stockValue += lineStockValue;
      return {
        id: randomUUID(),
        purchaseInvoiceLineId: line.purchaseInvoiceLineId,
        purchaseReceiptLineId: String(invoiceLine.purchase_receipt_line_id),
        itemId: String(invoiceLine.item_id),
        warehouseId: String(invoiceLine.warehouse_id),
        itemCode: String(invoiceLine.item_code),
        externalCodes: String(invoiceLine.external_codes ?? "[]"),
        invoicedQuantity,
        previouslyReturnedQuantity,
        returnQuantity,
        availableQuantity: stock.quantity,
        unitPrice,
        discountAmount,
        taxAmount,
        lineTotal,
        unitCost,
        stockValue: lineStockValue,
      };
    });
    const grandTotal = subtotal - discountTotal + taxTotal;
    sqlite
      .prepare(`
        INSERT INTO desktop_purchase_returns(
          id, organization_id, number, purchase_invoice_id, purchase_receipt_id, supplier_id,
          return_date, status, reason, notes, subtotal, discount_total, tax_total,
          grand_total, stock_value, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'DRAFT', ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        returnId,
        organization.id,
        number,
        parsed.data.purchaseInvoiceId,
        String(invoice.purchase_receipt_id),
        String(invoice.supplier_id),
        parsed.data.returnDate,
        parsed.data.reason?.trim() || null,
        parsed.data.notes ?? null,
        subtotal,
        discountTotal,
        taxTotal,
        grandTotal,
        stockValue,
        user.id,
      );
    const insertLine = sqlite.prepare(`
      INSERT INTO desktop_purchase_return_lines(
        id, purchase_return_id, purchase_invoice_line_id, purchase_receipt_line_id, organization_id,
        item_id, warehouse_id, item_code, external_codes, invoiced_quantity,
        previously_returned_quantity, return_quantity, available_quantity, unit_price,
        discount_amount, tax_amount, line_total, unit_cost, stock_value
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const line of lineRows) {
      insertLine.run(
        line.id,
        returnId,
        line.purchaseInvoiceLineId,
        line.purchaseReceiptLineId,
        organization.id,
        line.itemId,
        line.warehouseId,
        line.itemCode,
        line.externalCodes,
        line.invoicedQuantity,
        line.previouslyReturnedQuantity,
        line.returnQuantity,
        line.availableQuantity,
        line.unitPrice,
        line.discountAmount,
        line.taxAmount,
        line.lineTotal,
        line.unitCost,
        line.stockValue,
      );
    }
    sqlite.exec("COMMIT");
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not save purchase return" };
  }

  await db.insert(auditLogs).values({
    id: randomUUID(),
    organizationId: organization.id,
    userId: user.id,
    action: "CREATE",
    entityType: "DESKTOP_PURCHASE_RETURN",
    entityId: returnId,
    entityNumber: number,
    summary: "تم حفظ مرتجع مشتريات محلي كمسودة",
    metadata: { status: "DRAFT", sourceInvoiceId: parsed.data.purchaseInvoiceId },
  });
  revalidatePath("/desktop/erp/purchases/returns");
  redirect(`/desktop/erp/purchases/returns/${number}`);
}

export async function createDesktopSalesDeliveryAction(input: unknown): Promise<DesktopDocumentActionState> {
  const parsed = salesDeliverySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid sales delivery" };
  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();
  const deliveryId = randomUUID();
  let number = "";
  try {
    sqlite.exec("BEGIN IMMEDIATE");
    number = nextDocumentNumber("DN", organization.id);
    const order = sqlite
      .prepare("SELECT id, customer_id, status FROM desktop_sales_orders WHERE id = ? AND organization_id = ?")
      .get(parsed.data.salesOrderId, organization.id) as DbRow | undefined;
    if (!order) throw new Error("SALES_ORDER_NOT_FOUND");
    if (order.status !== "CONFIRMED") throw new Error("SALES_ORDER_MUST_BE_CONFIRMED");
    let totalQuantity = 0;
    let totalValue = 0;
    const lineRows = parsed.data.lines.map((line) => {
      const orderLine = sqlite
        .prepare(`
          SELECT id, item_id, warehouse_id, item_code, external_codes, quantity
          FROM desktop_sales_order_lines
          WHERE id = ? AND sales_order_id = ? AND organization_id = ?
        `)
        .get(line.salesOrderLineId, parsed.data.salesOrderId, organization.id) as DbRow | undefined;
      if (!orderLine) throw new Error("SALES_ORDER_LINE_NOT_FOUND");
      const delivered = sqlite
        .prepare(`
          SELECT COALESCE(SUM(sdl.delivered_quantity), 0) AS quantity
          FROM desktop_sales_delivery_lines sdl
          INNER JOIN desktop_sales_deliveries sd ON sd.id = sdl.sales_delivery_id
          WHERE sdl.sales_order_line_id = ? AND sd.status = 'CONFIRMED'
        `)
        .get(line.salesOrderLineId) as DbRow | undefined;
      const orderedQuantity = Number(orderLine.quantity);
      const previouslyDeliveredQuantity = Number(delivered?.quantity ?? 0);
      const deliveredQuantity = toScaledInteger(line.deliveredQuantity);
      if (deliveredQuantity > orderedQuantity - previouslyDeliveredQuantity) throw new Error("DELIVERY_EXCEEDS_REMAINING_QUANTITY");
      const stock = availableQuantity(String(orderLine.item_id), String(orderLine.warehouse_id));
      const valueChange = scaledLineValue(deliveredQuantity, stock.avgCost);
      totalQuantity += deliveredQuantity;
      totalValue += valueChange;
      return {
        id: randomUUID(),
        salesOrderLineId: line.salesOrderLineId,
        itemId: String(orderLine.item_id),
        warehouseId: String(orderLine.warehouse_id),
        itemCode: String(orderLine.item_code),
        externalCodes: String(orderLine.external_codes ?? "[]"),
        orderedQuantity,
        previouslyDeliveredQuantity,
        deliveredQuantity,
        availableQuantity: stock.quantity,
        unitCost: stock.avgCost,
        valueChange,
      };
    });
    sqlite
      .prepare(`
        INSERT INTO desktop_sales_deliveries(
          id, organization_id, number, sales_order_id, customer_id, delivery_date,
          status, notes, total_quantity, total_value, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, 'DRAFT', ?, ?, ?, ?)
      `)
      .run(deliveryId, organization.id, number, parsed.data.salesOrderId, String(order.customer_id), parsed.data.deliveryDate, parsed.data.notes ?? null, totalQuantity, totalValue, user.id);
    const insertLine = sqlite.prepare(`
      INSERT INTO desktop_sales_delivery_lines(
        id, sales_delivery_id, sales_order_line_id, organization_id, item_id, warehouse_id,
        item_code, external_codes, ordered_quantity, previously_delivered_quantity,
        delivered_quantity, available_quantity, unit_cost, value_change
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const line of lineRows) {
      insertLine.run(line.id, deliveryId, line.salesOrderLineId, organization.id, line.itemId, line.warehouseId, line.itemCode, line.externalCodes, line.orderedQuantity, line.previouslyDeliveredQuantity, line.deliveredQuantity, line.availableQuantity, line.unitCost, line.valueChange);
    }
    sqlite.exec("COMMIT");
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not save sales delivery" };
  }
  await db.insert(auditLogs).values({
    id: randomUUID(),
    organizationId: organization.id,
    userId: user.id,
    action: "CREATE",
    entityType: "DESKTOP_SALES_DELIVERY",
    entityId: deliveryId,
    entityNumber: number,
    summary: "تم حفظ أمر صرف بيع محلي كمسودة",
    metadata: { status: "DRAFT" },
  });
  revalidatePath("/desktop/erp/sales/deliveries");
  redirect(`/desktop/erp/sales/deliveries/${number}`);
}

export async function createDesktopSalesInvoiceAction(input: unknown): Promise<DesktopDocumentActionState> {
  const parsed = salesInvoiceSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid sales invoice" };
  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();
  const invoiceId = randomUUID();
  let number = "";
  try {
    sqlite.exec("BEGIN IMMEDIATE");
    number = nextDocumentNumber("SI", organization.id);
    const delivery = sqlite
      .prepare("SELECT id, sales_order_id, customer_id, status FROM desktop_sales_deliveries WHERE id = ? AND organization_id = ?")
      .get(parsed.data.salesDeliveryId, organization.id) as DbRow | undefined;
    if (!delivery) throw new Error("SALES_DELIVERY_NOT_FOUND");
    if (delivery.status !== "CONFIRMED") throw new Error("SALES_DELIVERY_MUST_BE_CONFIRMED");
    const existingInvoice = sqlite
      .prepare("SELECT id FROM desktop_sales_invoices WHERE sales_delivery_id = ? AND organization_id = ? AND status != 'CANCELLED' LIMIT 1")
      .get(parsed.data.salesDeliveryId, organization.id);
    if (existingInvoice) throw new Error("SALES_DELIVERY_ALREADY_INVOICED");
    let subtotal = 0;
    let discountTotal = 0;
    let taxTotal = 0;
    const lineRows = parsed.data.lines.map((line) => {
      const deliveryLine = sqlite
        .prepare(`
          SELECT id, item_id, item_code, external_codes, delivered_quantity
          FROM desktop_sales_delivery_lines
          WHERE id = ? AND sales_delivery_id = ? AND organization_id = ?
        `)
        .get(line.salesDeliveryLineId, parsed.data.salesDeliveryId, organization.id) as DbRow | undefined;
      if (!deliveryLine) throw new Error("SALES_DELIVERY_LINE_NOT_FOUND");
      const quantity = toScaledInteger(line.quantity);
      if (quantity > Number(deliveryLine.delivered_quantity ?? 0)) throw new Error("INVOICE_EXCEEDS_DELIVERED_QUANTITY");
      const unitPrice = toScaledInteger(line.unitPrice);
      const discountAmount = toScaledInteger(line.discountAmount);
      const taxAmount = toScaledInteger(line.taxAmount);
      const gross = scaledLineValue(quantity, unitPrice);
      const lineTotal = gross - discountAmount + taxAmount;
      subtotal += gross;
      discountTotal += discountAmount;
      taxTotal += taxAmount;
      return {
        id: randomUUID(),
        salesDeliveryLineId: line.salesDeliveryLineId,
        itemId: String(deliveryLine.item_id),
        itemCode: String(deliveryLine.item_code),
        externalCodes: String(deliveryLine.external_codes ?? "[]"),
        quantity,
        unitPrice,
        discountAmount,
        taxAmount,
        lineTotal,
      };
    });
    const grandTotal = subtotal - discountTotal + taxTotal;
    sqlite
      .prepare(`
        INSERT INTO desktop_sales_invoices(
          id, organization_id, number, sales_delivery_id, sales_order_id, customer_id,
          invoice_date, status, payment_status, customer_invoice_reference, notes,
          subtotal, discount_total, tax_total, grand_total, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'DRAFT', 'UNPAID', ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        invoiceId,
        organization.id,
        number,
        parsed.data.salesDeliveryId,
        String(delivery.sales_order_id),
        String(delivery.customer_id),
        parsed.data.invoiceDate,
        parsed.data.customerInvoiceReference?.trim() || null,
        parsed.data.notes ?? null,
        subtotal,
        discountTotal,
        taxTotal,
        grandTotal,
        user.id,
      );
    const insertLine = sqlite.prepare(`
      INSERT INTO desktop_sales_invoice_lines(
        id, sales_invoice_id, sales_delivery_line_id, organization_id, item_id,
        item_code, external_codes, quantity, unit_price, discount_amount, tax_amount, line_total
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const line of lineRows) {
      insertLine.run(line.id, invoiceId, line.salesDeliveryLineId, organization.id, line.itemId, line.itemCode, line.externalCodes, line.quantity, line.unitPrice, line.discountAmount, line.taxAmount, line.lineTotal);
    }
    sqlite.exec("COMMIT");
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not save sales invoice" };
  }
  await db.insert(auditLogs).values({
    id: randomUUID(),
    organizationId: organization.id,
    userId: user.id,
    action: "CREATE",
    entityType: "DESKTOP_SALES_INVOICE",
    entityId: invoiceId,
    entityNumber: number,
    summary: "تم حفظ فاتورة بيع محلية كمسودة",
    metadata: { status: "DRAFT", paymentStatus: "UNPAID" },
  });
  revalidatePath("/desktop/erp/sales/invoices");
  redirect(`/desktop/erp/sales/invoices/${number}`);
}

export async function createDesktopCustomerReceiptAction(input: unknown): Promise<DesktopDocumentActionState> {
  const parsed = customerReceiptSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid customer receipt" };
  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();
  const receiptId = randomUUID();
  let number = "";

  try {
    sqlite.exec("BEGIN IMMEDIATE");
    number = nextDocumentNumber("CR", organization.id);

    const invoice = sqlite
      .prepare(`
        SELECT id, customer_id, status, payment_status, grand_total
        FROM desktop_sales_invoices
        WHERE id = ? AND organization_id = ?
      `)
      .get(parsed.data.salesInvoiceId, organization.id) as DbRow | undefined;
    if (!invoice) throw new Error("SALES_INVOICE_NOT_FOUND");
    if (invoice.status !== "CONFIRMED") throw new Error("SALES_INVOICE_MUST_BE_CONFIRMED");
    if (invoice.payment_status === "PAID") throw new Error("SALES_INVOICE_ALREADY_PAID");

    const invoiceTotal = Number(invoice.grand_total ?? 0);
    const previouslyReceived = confirmedReceivedAmount(parsed.data.salesInvoiceId, organization.id);
    const amount = toScaledInteger(parsed.data.amount);
    if (amount > invoiceTotal - previouslyReceived) throw new Error("RECEIPT_EXCEEDS_REMAINING_AMOUNT");

    sqlite
      .prepare(`
        INSERT INTO desktop_customer_receipts(
          id, organization_id, number, sales_invoice_id, customer_id, receipt_date, status,
          method, reference, notes, invoice_total, previously_received, amount, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, 'DRAFT', ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        receiptId,
        organization.id,
        number,
        parsed.data.salesInvoiceId,
        String(invoice.customer_id),
        parsed.data.receiptDate,
        parsed.data.method,
        parsed.data.reference?.trim() || null,
        parsed.data.notes ?? null,
        invoiceTotal,
        previouslyReceived,
        amount,
        user.id,
      );
    sqlite.exec("COMMIT");
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not save customer receipt" };
  }

  await db.insert(auditLogs).values({
    id: randomUUID(),
    organizationId: organization.id,
    userId: user.id,
    action: "CREATE",
    entityType: "DESKTOP_CUSTOMER_RECEIPT",
    entityId: receiptId,
    entityNumber: number,
    summary: "تم حفظ سند تحصيل عميل محلي كمسودة",
    metadata: { status: "DRAFT" },
  });
  revalidatePath("/desktop/erp/sales/receipts");
  redirect(`/desktop/erp/sales/receipts/${number}`);
}

export async function createDesktopSalesReturnAction(input: unknown): Promise<DesktopDocumentActionState> {
  const parsed = salesReturnSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid sales return" };
  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();
  const returnId = randomUUID();
  let number = "";

  try {
    sqlite.exec("BEGIN IMMEDIATE");
    number = nextDocumentNumber("SR", organization.id);
    const invoice = sqlite
      .prepare("SELECT id, sales_delivery_id, customer_id, status FROM desktop_sales_invoices WHERE id = ? AND organization_id = ?")
      .get(parsed.data.salesInvoiceId, organization.id) as DbRow | undefined;
    if (!invoice) throw new Error("SALES_INVOICE_NOT_FOUND");
    if (invoice.status !== "CONFIRMED") throw new Error("SALES_INVOICE_MUST_BE_CONFIRMED");

    let subtotal = 0;
    let discountTotal = 0;
    let taxTotal = 0;
    let stockValue = 0;
    const lineRows = parsed.data.lines.map((line) => {
      const invoiceLine = sqlite
        .prepare(`
          SELECT sil.id, sil.sales_delivery_line_id, sil.item_id, sdl.warehouse_id, sil.item_code,
            sil.external_codes, sil.quantity, sil.unit_price, sdl.unit_cost
          FROM desktop_sales_invoice_lines sil
          INNER JOIN desktop_sales_delivery_lines sdl ON sdl.id = sil.sales_delivery_line_id
          WHERE sil.id = ? AND sil.sales_invoice_id = ? AND sil.organization_id = ?
        `)
        .get(line.salesInvoiceLineId, parsed.data.salesInvoiceId, organization.id) as DbRow | undefined;
      if (!invoiceLine) throw new Error("SALES_INVOICE_LINE_NOT_FOUND");
      const returnQuantity = toScaledInteger(line.returnQuantity);
      const previouslyReturnedQuantity = nonCancelledSalesReturnQuantity(line.salesInvoiceLineId, organization.id);
      const invoicedQuantity = Number(invoiceLine.quantity ?? 0);
      if (returnQuantity > invoicedQuantity - previouslyReturnedQuantity) throw new Error("RETURN_EXCEEDS_INVOICED_QUANTITY");
      const unitPrice = Number(invoiceLine.unit_price ?? 0);
      const unitCost = Number(invoiceLine.unit_cost ?? 0);
      const discountAmount = toScaledInteger(line.discountAmount);
      const taxAmount = toScaledInteger(line.taxAmount);
      const gross = scaledLineValue(returnQuantity, unitPrice);
      const lineTotal = gross - discountAmount + taxAmount;
      const lineStockValue = scaledLineValue(returnQuantity, unitCost);
      subtotal += gross;
      discountTotal += discountAmount;
      taxTotal += taxAmount;
      stockValue += lineStockValue;
      return {
        id: randomUUID(),
        salesInvoiceLineId: line.salesInvoiceLineId,
        salesDeliveryLineId: String(invoiceLine.sales_delivery_line_id),
        itemId: String(invoiceLine.item_id),
        warehouseId: String(invoiceLine.warehouse_id),
        itemCode: String(invoiceLine.item_code),
        externalCodes: String(invoiceLine.external_codes ?? "[]"),
        invoicedQuantity,
        previouslyReturnedQuantity,
        returnQuantity,
        unitPrice,
        discountAmount,
        taxAmount,
        lineTotal,
        unitCost,
        stockValue: lineStockValue,
      };
    });
    const grandTotal = subtotal - discountTotal + taxTotal;
    sqlite
      .prepare(`
        INSERT INTO desktop_sales_returns(
          id, organization_id, number, sales_invoice_id, sales_delivery_id, customer_id,
          return_date, status, reason, notes, subtotal, discount_total, tax_total,
          grand_total, stock_value, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'DRAFT', ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        returnId,
        organization.id,
        number,
        parsed.data.salesInvoiceId,
        String(invoice.sales_delivery_id),
        String(invoice.customer_id),
        parsed.data.returnDate,
        parsed.data.reason?.trim() || null,
        parsed.data.notes ?? null,
        subtotal,
        discountTotal,
        taxTotal,
        grandTotal,
        stockValue,
        user.id,
      );
    const insertLine = sqlite.prepare(`
      INSERT INTO desktop_sales_return_lines(
        id, sales_return_id, sales_invoice_line_id, sales_delivery_line_id, organization_id,
        item_id, warehouse_id, item_code, external_codes, invoiced_quantity,
        previously_returned_quantity, return_quantity, unit_price, discount_amount,
        tax_amount, line_total, unit_cost, stock_value
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const line of lineRows) {
      insertLine.run(
        line.id,
        returnId,
        line.salesInvoiceLineId,
        line.salesDeliveryLineId,
        organization.id,
        line.itemId,
        line.warehouseId,
        line.itemCode,
        line.externalCodes,
        line.invoicedQuantity,
        line.previouslyReturnedQuantity,
        line.returnQuantity,
        line.unitPrice,
        line.discountAmount,
        line.taxAmount,
        line.lineTotal,
        line.unitCost,
        line.stockValue,
      );
    }
    sqlite.exec("COMMIT");
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not save sales return" };
  }

  await db.insert(auditLogs).values({
    id: randomUUID(),
    organizationId: organization.id,
    userId: user.id,
    action: "CREATE",
    entityType: "DESKTOP_SALES_RETURN",
    entityId: returnId,
    entityNumber: number,
    summary: "تم حفظ مرتجع مبيعات محلي كمسودة",
    metadata: { status: "DRAFT", sourceInvoiceId: parsed.data.salesInvoiceId },
  });
  revalidatePath("/desktop/erp/sales/returns");
  redirect(`/desktop/erp/sales/returns/${number}`);
}

function confirmSalesDelivery(number: string, organizationId: string, userId: string): DesktopConfirmInternalState {
  const { sqlite } = getDesktopDrizzle();
  const delivery = sqlite
    .prepare("SELECT id, status FROM desktop_sales_deliveries WHERE organization_id = ? AND number = ?")
    .get(organizationId, number) as DbRow | undefined;
  if (!delivery) return { ok: false, error: "Document not found" };
  if (delivery.status !== "DRAFT") return { ok: false, error: "Only draft documents can be confirmed" };
  const lines = sqlite
    .prepare("SELECT id, item_id, warehouse_id, delivered_quantity, unit_cost, value_change FROM desktop_sales_delivery_lines WHERE sales_delivery_id = ?")
    .all(String(delivery.id)) as DbRow[];
  sqlite.exec("BEGIN IMMEDIATE");
  try {
    for (const line of lines) {
      const current = sqlite
        .prepare("SELECT id, quantity, avg_cost FROM item_balances WHERE item_id = ? AND warehouse_id = ?")
        .get(String(line.item_id), String(line.warehouse_id)) as DbRow | undefined;
      const currentQuantity = Number(current?.quantity ?? 0);
      const deliveredQuantity = Number(line.delivered_quantity ?? 0);
      if (!current || currentQuantity < deliveredQuantity) throw new Error("INSUFFICIENT_STOCK");
      sqlite
        .prepare("UPDATE item_balances SET quantity = ?, updated_at = ? WHERE id = ?")
        .run(currentQuantity - deliveredQuantity, Date.now(), String(current.id));
      sqlite
        .prepare(`
          INSERT INTO desktop_stock_movements(
            id, organization_id, item_id, warehouse_id, direction, quantity, unit_cost,
            value_change, source_type, source_id, source_number, source_line_id, created_by
          ) VALUES (?, ?, ?, ?, 'OUT', ?, ?, ?, 'SALES_DELIVERY', ?, ?, ?, ?)
        `)
        .run(randomUUID(), organizationId, String(line.item_id), String(line.warehouse_id), deliveredQuantity, Number(line.unit_cost ?? 0), -Math.abs(Number(line.value_change ?? 0)), String(delivery.id), number, String(line.id), userId);
    }
    sqlite
      .prepare("UPDATE desktop_sales_deliveries SET status = 'CONFIRMED', confirmed_at = ?, updated_at = ? WHERE id = ?")
      .run(Date.now(), Date.now(), String(delivery.id));
    sqlite.exec("COMMIT");
    return { ok: true, entityId: String(delivery.id) };
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not confirm sales delivery" };
  }
}

function confirmSalesReturn(number: string, organizationId: string, userId: string): DesktopConfirmInternalState {
  const { sqlite } = getDesktopDrizzle();
  const salesReturn = sqlite
    .prepare("SELECT id, status FROM desktop_sales_returns WHERE organization_id = ? AND number = ?")
    .get(organizationId, number) as DbRow | undefined;
  if (!salesReturn) return { ok: false, error: "Document not found" };
  if (salesReturn.status !== "DRAFT") return { ok: false, error: "Only draft documents can be confirmed" };
  const lines = sqlite
    .prepare("SELECT id, item_id, warehouse_id, return_quantity, unit_cost, stock_value FROM desktop_sales_return_lines WHERE sales_return_id = ?")
    .all(String(salesReturn.id)) as DbRow[];

  sqlite.exec("BEGIN IMMEDIATE");
  try {
    for (const line of lines) {
      const itemId = String(line.item_id);
      const warehouseId = String(line.warehouse_id);
      const returnQuantity = Number(line.return_quantity);
      const unitCost = Number(line.unit_cost);
      const current = sqlite
        .prepare("SELECT id, quantity, avg_cost FROM item_balances WHERE item_id = ? AND warehouse_id = ?")
        .get(itemId, warehouseId) as DbRow | undefined;
      if (current) {
        const currentQuantity = Number(current.quantity ?? 0);
        const currentCost = Number(current.avg_cost ?? 0);
        const newQuantity = currentQuantity + returnQuantity;
        const newCost = newQuantity > 0
          ? Math.round((scaledLineValue(currentQuantity, currentCost) + scaledLineValue(returnQuantity, unitCost)) * 10_000 / newQuantity)
          : unitCost;
        sqlite
          .prepare("UPDATE item_balances SET quantity = ?, avg_cost = ?, updated_at = ? WHERE id = ?")
          .run(newQuantity, newCost, Date.now(), String(current.id));
      } else {
        sqlite
          .prepare("INSERT INTO item_balances(id, item_id, warehouse_id, quantity, avg_cost, updated_at) VALUES (?, ?, ?, ?, ?, ?)")
          .run(randomUUID(), itemId, warehouseId, returnQuantity, unitCost, Date.now());
      }
      sqlite
        .prepare(`
          INSERT INTO desktop_stock_movements(
            id, organization_id, item_id, warehouse_id, direction, quantity, unit_cost,
            value_change, source_type, source_id, source_number, source_line_id, created_by
          ) VALUES (?, ?, ?, ?, 'IN', ?, ?, ?, 'SALES_RETURN', ?, ?, ?, ?)
        `)
        .run(
          randomUUID(),
          organizationId,
          itemId,
          warehouseId,
          returnQuantity,
          unitCost,
          Number(line.stock_value ?? 0),
          String(salesReturn.id),
          number,
          String(line.id),
          userId,
        );
    }
    sqlite
      .prepare("UPDATE desktop_sales_returns SET status = 'CONFIRMED', confirmed_at = ?, updated_at = ? WHERE id = ?")
      .run(Date.now(), Date.now(), String(salesReturn.id));
    sqlite.exec("COMMIT");
    return { ok: true, entityId: String(salesReturn.id) };
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not confirm sales return" };
  }
}

export async function createDesktopJournalEntryAction(input: unknown): Promise<DesktopDocumentActionState> {
  const parsed = journalEntrySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid journal entry" };
  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();
  const debitTotal = parsed.data.lines.reduce((sum, line) => sum + toScaledInteger(line.debit), 0);
  const creditTotal = parsed.data.lines.reduce((sum, line) => sum + toScaledInteger(line.credit), 0);
  if (debitTotal !== creditTotal) return { ok: false, error: "Journal entry must be balanced" };
  if (debitTotal <= 0) return { ok: false, error: "Journal entry total must be greater than zero" };

  const accountRows = sqlite
    .prepare(`SELECT id FROM desktop_accounts WHERE organization_id = ? AND is_active = 1`)
    .all(organization.id) as DbRow[];
  const validAccounts = new Set(accountRows.map((row) => String(row.id)));
  if (parsed.data.lines.some((line) => !validAccounts.has(line.accountId))) return { ok: false, error: "Invalid account selected" };

  const id = randomUUID();
  const number = nextDocumentNumber("JV", organization.id);
  const now = Date.now();
  sqlite.exec("BEGIN IMMEDIATE");
  try {
    sqlite
      .prepare(`
        INSERT INTO desktop_journal_entries(
          id, organization_id, number, entry_date, status, memo, source_type,
          total_debit, total_credit, created_by, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, 'DRAFT', ?, 'MANUAL', ?, ?, ?, ?, ?)
      `)
      .run(id, organization.id, number, parsed.data.entryDate, parsed.data.memo ?? null, debitTotal, creditTotal, user.id, now, now);
    const insertLine = sqlite.prepare(`
      INSERT INTO desktop_journal_entry_lines(
        id, journal_entry_id, organization_id, account_id, description, debit, credit, created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const line of parsed.data.lines) {
      insertLine.run(
        randomUUID(),
        id,
        organization.id,
        line.accountId,
        line.description ?? null,
        toScaledInteger(line.debit),
        toScaledInteger(line.credit),
        now,
      );
    }
    sqlite.exec("COMMIT");
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not save journal entry" };
  }

  await db.insert(auditLogs).values({
    id: randomUUID(),
    organizationId: organization.id,
    userId: user.id,
    action: "CREATE",
    entityType: "DESKTOP_JOURNAL_ENTRY",
    entityId: id,
    entityNumber: number,
    summary: "تم حفظ قيد يومية يدوي كمسودة محلية",
    metadata: { status: "DRAFT", totalDebit: debitTotal, totalCredit: creditTotal },
  });
  revalidatePath("/desktop/erp/accounting/journal");
  redirect(`/desktop/erp/accounting/journal/${number}`);
}

export async function createDesktopAccountAction(input: unknown): Promise<DesktopDocumentActionState> {
  const parsed = accountSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid account" };
  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();
  const exists = sqlite
    .prepare("SELECT id FROM desktop_accounts WHERE organization_id = ? AND code = ?")
    .get(organization.id, parsed.data.code) as DbRow | undefined;
  if (exists) return { ok: false, error: "Account code already exists" };

  const id = randomUUID();
  await db.insert(desktopAccounts).values({
    id,
    organizationId: organization.id,
    code: parsed.data.code,
    nameAr: parsed.data.nameAr,
    type: parsed.data.type,
  });
  await db.insert(auditLogs).values({
    id: randomUUID(),
    organizationId: organization.id,
    userId: user.id,
    action: "CREATE",
    entityType: "DESKTOP_ACCOUNT",
    entityId: id,
    entityNumber: parsed.data.code,
    summary: "تم إنشاء حساب محلي في دليل الحسابات",
    metadata: { code: parsed.data.code, type: parsed.data.type },
  });
  revalidatePath("/desktop/erp/accounting/chart");
  revalidatePath("/desktop/erp/accounting/journal/new");
  return { ok: true };
}

function confirmSupplierPayment(number: string, organizationId: string): DesktopConfirmInternalState {
  const { sqlite } = getDesktopDrizzle();
  const payment = sqlite
    .prepare(`
      SELECT id, purchase_invoice_id, status, amount
      FROM desktop_supplier_payments
      WHERE organization_id = ? AND number = ?
    `)
    .get(organizationId, number) as DbRow | undefined;
  if (!payment) return { ok: false, error: "Document not found" };
  if (payment.status !== "DRAFT") return { ok: false, error: "Only draft documents can be confirmed" };

  const invoice = sqlite
    .prepare("SELECT id, grand_total, status FROM desktop_purchase_invoices WHERE id = ? AND organization_id = ?")
    .get(String(payment.purchase_invoice_id), organizationId) as DbRow | undefined;
  if (!invoice) return { ok: false, error: "Purchase invoice not found" };
  if (invoice.status !== "CONFIRMED") return { ok: false, error: "Purchase invoice must be confirmed" };

  const currentPaid = confirmedPaidAmount(String(payment.purchase_invoice_id), organizationId);
  const newPaid = currentPaid + Number(payment.amount ?? 0);
  const invoiceTotal = Number(invoice.grand_total ?? 0);
  if (newPaid > invoiceTotal) return { ok: false, error: "Payment exceeds remaining amount" };
  const paymentStatus = newPaid === invoiceTotal ? "PAID" : "PARTIAL";

  sqlite.exec("BEGIN IMMEDIATE");
  try {
    sqlite
      .prepare("UPDATE desktop_supplier_payments SET status = 'CONFIRMED', confirmed_at = ?, updated_at = ? WHERE id = ?")
      .run(Date.now(), Date.now(), String(payment.id));
    sqlite
      .prepare("UPDATE desktop_purchase_invoices SET payment_status = ?, updated_at = ? WHERE id = ?")
      .run(paymentStatus, Date.now(), String(payment.purchase_invoice_id));
    sqlite.exec("COMMIT");
    return { ok: true, entityId: String(payment.id), invoiceId: String(payment.purchase_invoice_id), paymentStatus };
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not confirm supplier payment" };
  }
}

function confirmPurchaseReturn(number: string, organizationId: string, userId: string): DesktopConfirmInternalState {
  const { sqlite } = getDesktopDrizzle();
  const purchaseReturn = sqlite
    .prepare("SELECT id, status FROM desktop_purchase_returns WHERE organization_id = ? AND number = ?")
    .get(organizationId, number) as DbRow | undefined;
  if (!purchaseReturn) return { ok: false, error: "Document not found" };
  if (purchaseReturn.status !== "DRAFT") return { ok: false, error: "Only draft documents can be confirmed" };
  const lines = sqlite
    .prepare("SELECT id, item_id, warehouse_id, return_quantity, unit_cost, stock_value FROM desktop_purchase_return_lines WHERE purchase_return_id = ?")
    .all(String(purchaseReturn.id)) as DbRow[];

  sqlite.exec("BEGIN IMMEDIATE");
  try {
    for (const line of lines) {
      const current = sqlite
        .prepare("SELECT id, quantity, avg_cost FROM item_balances WHERE item_id = ? AND warehouse_id = ?")
        .get(String(line.item_id), String(line.warehouse_id)) as DbRow | undefined;
      const currentQuantity = Number(current?.quantity ?? 0);
      const returnQuantity = Number(line.return_quantity ?? 0);
      if (!current || currentQuantity < returnQuantity) throw new Error("INSUFFICIENT_STOCK");
      sqlite
        .prepare("UPDATE item_balances SET quantity = ?, updated_at = ? WHERE id = ?")
        .run(currentQuantity - returnQuantity, Date.now(), String(current.id));
      sqlite
        .prepare(`
          INSERT INTO desktop_stock_movements(
            id, organization_id, item_id, warehouse_id, direction, quantity, unit_cost,
            value_change, source_type, source_id, source_number, source_line_id, created_by
          ) VALUES (?, ?, ?, ?, 'OUT', ?, ?, ?, 'PURCHASE_RETURN', ?, ?, ?, ?)
        `)
        .run(
          randomUUID(),
          organizationId,
          String(line.item_id),
          String(line.warehouse_id),
          returnQuantity,
          Number(line.unit_cost ?? 0),
          -Math.abs(Number(line.stock_value ?? 0)),
          String(purchaseReturn.id),
          number,
          String(line.id),
          userId,
        );
    }
    sqlite
      .prepare("UPDATE desktop_purchase_returns SET status = 'CONFIRMED', confirmed_at = ?, updated_at = ? WHERE id = ?")
      .run(Date.now(), Date.now(), String(purchaseReturn.id));
    sqlite.exec("COMMIT");
    return { ok: true, entityId: String(purchaseReturn.id) };
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not confirm purchase return" };
  }
}

function confirmStockTransfer(number: string, organizationId: string, userId: string): DesktopConfirmInternalState {
  const { sqlite } = getDesktopDrizzle();
  const transfer = sqlite
    .prepare("SELECT id, status FROM desktop_stock_transfers WHERE organization_id = ? AND number = ?")
    .get(organizationId, number) as DbRow | undefined;
  if (!transfer) return { ok: false, error: "Document not found" };
  if (transfer.status !== "DRAFT") return { ok: false, error: "Only draft documents can be confirmed" };

  const lines = sqlite
    .prepare(`
      SELECT id, item_id, from_warehouse_id, to_warehouse_id, quantity
      FROM desktop_stock_transfer_lines
      WHERE stock_transfer_id = ?
    `)
    .all(String(transfer.id)) as DbRow[];
  if (!lines.length) return { ok: false, error: "Stock transfer has no lines" };

  sqlite.exec("BEGIN IMMEDIATE");
  try {
    let totalValue = 0;
    for (const line of lines) {
      const itemId = String(line.item_id);
      const fromWarehouseId = String(line.from_warehouse_id);
      const toWarehouseId = String(line.to_warehouse_id);
      const transferQuantity = Number(line.quantity ?? 0);
      if (fromWarehouseId === toWarehouseId) throw new Error("TRANSFER_WAREHOUSES_MUST_DIFFER");

      const source = sqlite
        .prepare("SELECT id, quantity, avg_cost FROM item_balances WHERE item_id = ? AND warehouse_id = ?")
        .get(itemId, fromWarehouseId) as DbRow | undefined;
      const sourceQuantity = Number(source?.quantity ?? 0);
      const unitCost = Number(source?.avg_cost ?? 0);
      if (!source || sourceQuantity < transferQuantity) throw new Error("INSUFFICIENT_STOCK");
      const lineValue = scaledLineValue(transferQuantity, unitCost);
      totalValue += lineValue;

      sqlite
        .prepare("UPDATE item_balances SET quantity = ?, updated_at = ? WHERE id = ?")
        .run(sourceQuantity - transferQuantity, Date.now(), String(source.id));

      const destination = sqlite
        .prepare("SELECT id, quantity, avg_cost FROM item_balances WHERE item_id = ? AND warehouse_id = ?")
        .get(itemId, toWarehouseId) as DbRow | undefined;
      if (destination) {
        const destinationQuantity = Number(destination.quantity ?? 0);
        const destinationCost = Number(destination.avg_cost ?? 0);
        const newQuantity = destinationQuantity + transferQuantity;
        const newCost = newQuantity > 0
          ? Math.round((scaledLineValue(destinationQuantity, destinationCost) + lineValue) * 10_000 / newQuantity)
          : unitCost;
        sqlite
          .prepare("UPDATE item_balances SET quantity = ?, avg_cost = ?, updated_at = ? WHERE id = ?")
          .run(newQuantity, newCost, Date.now(), String(destination.id));
      } else {
        sqlite
          .prepare("INSERT INTO item_balances(id, item_id, warehouse_id, quantity, avg_cost, updated_at) VALUES (?, ?, ?, ?, ?, ?)")
          .run(randomUUID(), itemId, toWarehouseId, transferQuantity, unitCost, Date.now());
      }

      sqlite
        .prepare("UPDATE desktop_stock_transfer_lines SET unit_cost = ?, line_value = ? WHERE id = ?")
        .run(unitCost, lineValue, String(line.id));

      const insertMovement = sqlite.prepare(`
        INSERT INTO desktop_stock_movements(
          id, organization_id, item_id, warehouse_id, direction, quantity, unit_cost,
          value_change, source_type, source_id, source_number, source_line_id, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'STOCK_TRANSFER', ?, ?, ?, ?)
      `);
      insertMovement.run(
        randomUUID(),
        organizationId,
        itemId,
        fromWarehouseId,
        "OUT",
        transferQuantity,
        unitCost,
        -Math.abs(lineValue),
        String(transfer.id),
        number,
        String(line.id),
        userId,
      );
      insertMovement.run(
        randomUUID(),
        organizationId,
        itemId,
        toWarehouseId,
        "IN",
        transferQuantity,
        unitCost,
        lineValue,
        String(transfer.id),
        number,
        String(line.id),
        userId,
      );
    }

    sqlite
      .prepare("UPDATE desktop_stock_transfers SET status = 'CONFIRMED', total_value = ?, confirmed_at = ?, updated_at = ? WHERE id = ?")
      .run(totalValue, Date.now(), Date.now(), String(transfer.id));
    sqlite.exec("COMMIT");
    return { ok: true, entityId: String(transfer.id) };
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not confirm stock transfer" };
  }
}

function confirmStockAdjustment(number: string, organizationId: string, userId: string): DesktopConfirmInternalState {
  const { sqlite } = getDesktopDrizzle();
  const adjustment = sqlite
    .prepare("SELECT id, status FROM desktop_stock_adjustments WHERE organization_id = ? AND number = ?")
    .get(organizationId, number) as DbRow | undefined;
  if (!adjustment) return { ok: false, error: "Document not found" };
  if (adjustment.status !== "DRAFT") return { ok: false, error: "Only draft documents can be confirmed" };

  const lines = sqlite
    .prepare(`
      SELECT id, item_id, warehouse_id, mode, entered_value, unit_cost
      FROM desktop_stock_adjustment_lines
      WHERE stock_adjustment_id = ?
    `)
    .all(String(adjustment.id)) as DbRow[];
  if (!lines.length) return { ok: false, error: "Stock adjustment has no lines" };

  sqlite.exec("BEGIN IMMEDIATE");
  try {
    let totalValue = 0;
    for (const line of lines) {
      const itemId = String(line.item_id);
      const warehouseId = String(line.warehouse_id);
      const current = sqlite
        .prepare("SELECT id, quantity, avg_cost FROM item_balances WHERE item_id = ? AND warehouse_id = ?")
        .get(itemId, warehouseId) as DbRow | undefined;
      const currentQuantity = Number(current?.quantity ?? 0);
      const currentCost = Number(current?.avg_cost ?? 0);
      const enteredValue = Number(line.entered_value ?? 0);
      const deltaQuantity = String(line.mode) === "set" ? enteredValue - currentQuantity : enteredValue;
      if (deltaQuantity === 0) continue;
      if (deltaQuantity < 0 && Math.abs(deltaQuantity) > currentQuantity) throw new Error("INSUFFICIENT_STOCK");

      const providedCost = Number(line.unit_cost ?? 0);
      const unitCost = deltaQuantity > 0 ? (providedCost > 0 ? providedCost : currentCost) : currentCost;
      const lineValue = scaledLineValue(Math.abs(deltaQuantity), unitCost);
      totalValue += lineValue;

      if (deltaQuantity > 0) {
        if (current) {
          const newQuantity = currentQuantity + deltaQuantity;
          const newCost = newQuantity > 0
            ? Math.round((scaledLineValue(currentQuantity, currentCost) + lineValue) * 10_000 / newQuantity)
            : unitCost;
          sqlite
            .prepare("UPDATE item_balances SET quantity = ?, avg_cost = ?, updated_at = ? WHERE id = ?")
            .run(newQuantity, newCost, Date.now(), String(current.id));
        } else {
          sqlite
            .prepare("INSERT INTO item_balances(id, item_id, warehouse_id, quantity, avg_cost, updated_at) VALUES (?, ?, ?, ?, ?, ?)")
            .run(randomUUID(), itemId, warehouseId, deltaQuantity, unitCost, Date.now());
        }
      } else {
        if (!current) throw new Error("INSUFFICIENT_STOCK");
        sqlite
          .prepare("UPDATE item_balances SET quantity = ?, updated_at = ? WHERE id = ?")
          .run(currentQuantity - Math.abs(deltaQuantity), Date.now(), String(current.id));
      }

      sqlite
        .prepare("UPDATE desktop_stock_adjustment_lines SET available_quantity = ?, delta_quantity = ?, unit_cost = ?, line_value = ? WHERE id = ?")
        .run(currentQuantity, deltaQuantity, unitCost, lineValue, String(line.id));
      sqlite
        .prepare(`
          INSERT INTO desktop_stock_movements(
            id, organization_id, item_id, warehouse_id, direction, quantity, unit_cost,
            value_change, source_type, source_id, source_number, source_line_id, created_by
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'STOCK_ADJUSTMENT', ?, ?, ?, ?)
        `)
        .run(
          randomUUID(),
          organizationId,
          itemId,
          warehouseId,
          deltaQuantity > 0 ? "IN" : "OUT",
          Math.abs(deltaQuantity),
          unitCost,
          deltaQuantity > 0 ? lineValue : -Math.abs(lineValue),
          String(adjustment.id),
          number,
          String(line.id),
          userId,
        );
    }
    if (totalValue === 0) throw new Error("NO_ADJUSTMENT_DELTA");

    sqlite
      .prepare("UPDATE desktop_stock_adjustments SET status = 'CONFIRMED', total_value = ?, confirmed_at = ?, updated_at = ? WHERE id = ?")
      .run(totalValue, Date.now(), Date.now(), String(adjustment.id));
    sqlite.exec("COMMIT");
    return { ok: true, entityId: String(adjustment.id) };
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not confirm stock adjustment" };
  }
}

function confirmCustomerReceipt(number: string, organizationId: string): DesktopConfirmInternalState {
  const { sqlite } = getDesktopDrizzle();
  const receipt = sqlite
    .prepare(`
      SELECT id, sales_invoice_id, status, amount
      FROM desktop_customer_receipts
      WHERE organization_id = ? AND number = ?
    `)
    .get(organizationId, number) as DbRow | undefined;
  if (!receipt) return { ok: false, error: "Document not found" };
  if (receipt.status !== "DRAFT") return { ok: false, error: "Only draft documents can be confirmed" };

  const invoice = sqlite
    .prepare("SELECT id, grand_total, status FROM desktop_sales_invoices WHERE id = ? AND organization_id = ?")
    .get(String(receipt.sales_invoice_id), organizationId) as DbRow | undefined;
  if (!invoice) return { ok: false, error: "Sales invoice not found" };
  if (invoice.status !== "CONFIRMED") return { ok: false, error: "Sales invoice must be confirmed" };

  const currentReceived = confirmedReceivedAmount(String(receipt.sales_invoice_id), organizationId);
  const newReceived = currentReceived + Number(receipt.amount ?? 0);
  const invoiceTotal = Number(invoice.grand_total ?? 0);
  if (newReceived > invoiceTotal) return { ok: false, error: "Receipt exceeds remaining amount" };
  const paymentStatus = newReceived === invoiceTotal ? "PAID" : "PARTIAL";

  sqlite.exec("BEGIN IMMEDIATE");
  try {
    sqlite
      .prepare("UPDATE desktop_customer_receipts SET status = 'CONFIRMED', confirmed_at = ?, updated_at = ? WHERE id = ?")
      .run(Date.now(), Date.now(), String(receipt.id));
    sqlite
      .prepare("UPDATE desktop_sales_invoices SET payment_status = ?, updated_at = ? WHERE id = ?")
      .run(paymentStatus, Date.now(), String(receipt.sales_invoice_id));
    sqlite.exec("COMMIT");
    return { ok: true, entityId: String(receipt.id), invoiceId: String(receipt.sales_invoice_id), paymentStatus };
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not confirm customer receipt" };
  }
}

function confirmPurchaseReceipt(number: string, organizationId: string, userId: string): DesktopConfirmInternalState {
  const { sqlite } = getDesktopDrizzle();
  const receipt = sqlite
    .prepare("SELECT id, status FROM desktop_purchase_receipts WHERE organization_id = ? AND number = ?")
    .get(organizationId, number) as DbRow | undefined;
  if (!receipt) return { ok: false, error: "Document not found" };
  if (receipt.status !== "DRAFT") return { ok: false, error: "Only draft documents can be confirmed" };

  const lines = sqlite
    .prepare(`
      SELECT id, item_id, warehouse_id, received_quantity, unit_cost, line_value
      FROM desktop_purchase_receipt_lines
      WHERE purchase_receipt_id = ?
    `)
    .all(String(receipt.id)) as DbRow[];

  sqlite.exec("BEGIN IMMEDIATE");
  try {
    for (const line of lines) {
      const itemId = String(line.item_id);
      const warehouseId = String(line.warehouse_id);
      const receivedQuantity = Number(line.received_quantity);
      const unitCost = Number(line.unit_cost);
      const current = sqlite
        .prepare("SELECT id, quantity, avg_cost FROM item_balances WHERE item_id = ? AND warehouse_id = ?")
        .get(itemId, warehouseId) as DbRow | undefined;
      if (current) {
        const currentQuantity = Number(current.quantity ?? 0);
        const currentCost = Number(current.avg_cost ?? 0);
        const newQuantity = currentQuantity + receivedQuantity;
        const newCost = newQuantity > 0
          ? Math.round((scaledLineValue(currentQuantity, currentCost) + scaledLineValue(receivedQuantity, unitCost)) * 10_000 / newQuantity)
          : unitCost;
        sqlite
          .prepare("UPDATE item_balances SET quantity = ?, avg_cost = ?, updated_at = ? WHERE id = ?")
          .run(newQuantity, newCost, Date.now(), String(current.id));
      } else {
        sqlite
          .prepare("INSERT INTO item_balances(id, item_id, warehouse_id, quantity, avg_cost, updated_at) VALUES (?, ?, ?, ?, ?, ?)")
          .run(randomUUID(), itemId, warehouseId, receivedQuantity, unitCost, Date.now());
      }
      sqlite
        .prepare(`
          INSERT INTO desktop_stock_movements(
            id, organization_id, item_id, warehouse_id, direction, quantity, unit_cost,
            value_change, source_type, source_id, source_number, source_line_id, created_by
          ) VALUES (?, ?, ?, ?, 'IN', ?, ?, ?, 'PURCHASE_RECEIPT', ?, ?, ?, ?)
        `)
        .run(
          randomUUID(),
          organizationId,
          itemId,
          warehouseId,
          receivedQuantity,
          unitCost,
          Number(line.line_value ?? 0),
          String(receipt.id),
          number,
          String(line.id),
          userId,
        );
    }
    sqlite
      .prepare("UPDATE desktop_purchase_receipts SET status = 'CONFIRMED', confirmed_at = ?, updated_at = ? WHERE id = ?")
      .run(Date.now(), Date.now(), String(receipt.id));
    sqlite.exec("COMMIT");
    return { ok: true, entityId: String(receipt.id) };
  } catch (error) {
    sqlite.exec("ROLLBACK");
    return { ok: false, error: error instanceof Error ? error.message : "Could not confirm purchase receipt" };
  }
}

export async function confirmDesktopDocumentAction(input: { type: "purchase" | "sales" | "purchaseReceipt" | "purchaseInvoice" | "supplierPayment" | "purchaseReturn" | "salesDelivery" | "salesInvoice" | "customerReceipt" | "salesReturn" | "stockTransfer" | "stockAdjustment" | "journalEntry"; number: string }): Promise<DesktopDocumentActionState> {
  const parsed = z.object({ type: z.enum(["purchase", "sales", "purchaseReceipt", "purchaseInvoice", "supplierPayment", "purchaseReturn", "salesDelivery", "salesInvoice", "customerReceipt", "salesReturn", "stockTransfer", "stockAdjustment", "journalEntry"]), number: z.string().min(3) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid document" };
  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();
  if (parsed.data.type === "purchaseReceipt") {
    const confirmed = confirmPurchaseReceipt(parsed.data.number, organization.id, user.id);
    if (!confirmed.ok) return confirmed;
    await db.insert(auditLogs).values({
      id: randomUUID(),
      organizationId: organization.id,
      userId: user.id,
      action: "CONFIRM",
      entityType: "DESKTOP_PURCHASE_RECEIPT",
      entityId: confirmed.entityId,
      entityNumber: parsed.data.number,
      summary: "تم تأكيد استلام الشراء وتحديث المخزون المحلي",
      metadata: { status: "CONFIRMED", stockMovement: true },
    });
    revalidatePath(`/desktop/erp/purchases/receipts/${parsed.data.number}`);
    revalidatePath("/desktop/erp/inventory/stock");
    return { ok: true };
  }
  if (parsed.data.type === "supplierPayment") {
    const confirmed = confirmSupplierPayment(parsed.data.number, organization.id);
    if (!confirmed.ok) return confirmed;
    await db.insert(auditLogs).values({
      id: randomUUID(),
      organizationId: organization.id,
      userId: user.id,
      action: "CONFIRM",
      entityType: "DESKTOP_SUPPLIER_PAYMENT",
      entityId: confirmed.entityId,
      entityNumber: parsed.data.number,
      summary: "تم تأكيد سند دفع المورد وتحديث حالة دفع الفاتورة",
      metadata: { status: "CONFIRMED", paymentStatus: confirmed.paymentStatus, invoiceId: confirmed.invoiceId },
    });
    revalidatePath(`/desktop/erp/purchases/payments/${parsed.data.number}`);
    revalidatePath("/desktop/erp/purchases/invoices");
    return { ok: true };
  }
  if (parsed.data.type === "purchaseReturn") {
    const confirmed = confirmPurchaseReturn(parsed.data.number, organization.id, user.id);
    if (!confirmed.ok) return confirmed;
    await db.insert(auditLogs).values({
      id: randomUUID(),
      organizationId: organization.id,
      userId: user.id,
      action: "CONFIRM",
      entityType: "DESKTOP_PURCHASE_RETURN",
      entityId: confirmed.entityId,
      entityNumber: parsed.data.number,
      summary: "تم تأكيد مرتجع المشتريات وتحديث المخزون المحلي",
      metadata: { status: "CONFIRMED", stockMovement: true },
    });
    revalidatePath(`/desktop/erp/purchases/returns/${parsed.data.number}`);
    revalidatePath("/desktop/erp/inventory/stock");
    revalidatePath("/desktop/erp/purchases/returns");
    return { ok: true };
  }
  if (parsed.data.type === "customerReceipt") {
    const confirmed = confirmCustomerReceipt(parsed.data.number, organization.id);
    if (!confirmed.ok) return confirmed;
    await db.insert(auditLogs).values({
      id: randomUUID(),
      organizationId: organization.id,
      userId: user.id,
      action: "CONFIRM",
      entityType: "DESKTOP_CUSTOMER_RECEIPT",
      entityId: confirmed.entityId,
      entityNumber: parsed.data.number,
      summary: "تم تأكيد سند تحصيل العميل وتحديث حالة تحصيل الفاتورة",
      metadata: { status: "CONFIRMED", paymentStatus: confirmed.paymentStatus, invoiceId: confirmed.invoiceId },
    });
    revalidatePath(`/desktop/erp/sales/receipts/${parsed.data.number}`);
    revalidatePath("/desktop/erp/sales/invoices");
    return { ok: true };
  }
  if (parsed.data.type === "salesDelivery") {
    const confirmed = confirmSalesDelivery(parsed.data.number, organization.id, user.id);
    if (!confirmed.ok) return confirmed;
    await db.insert(auditLogs).values({
      id: randomUUID(),
      organizationId: organization.id,
      userId: user.id,
      action: "CONFIRM",
      entityType: "DESKTOP_SALES_DELIVERY",
      entityId: confirmed.entityId,
      entityNumber: parsed.data.number,
      summary: "تم تأكيد أمر الصرف وتحديث المخزون المحلي",
      metadata: { status: "CONFIRMED", stockMovement: true },
    });
    revalidatePath(`/desktop/erp/sales/deliveries/${parsed.data.number}`);
    revalidatePath("/desktop/erp/inventory/stock");
    return { ok: true };
  }
  if (parsed.data.type === "salesReturn") {
    const confirmed = confirmSalesReturn(parsed.data.number, organization.id, user.id);
    if (!confirmed.ok) return confirmed;
    await db.insert(auditLogs).values({
      id: randomUUID(),
      organizationId: organization.id,
      userId: user.id,
      action: "CONFIRM",
      entityType: "DESKTOP_SALES_RETURN",
      entityId: confirmed.entityId,
      entityNumber: parsed.data.number,
      summary: "تم تأكيد مرتجع المبيعات وتحديث المخزون المحلي",
      metadata: { status: "CONFIRMED", stockMovement: true },
    });
    revalidatePath(`/desktop/erp/sales/returns/${parsed.data.number}`);
    revalidatePath("/desktop/erp/inventory/stock");
    revalidatePath("/desktop/erp/sales/returns");
    return { ok: true };
  }
  if (parsed.data.type === "stockTransfer") {
    const confirmed = confirmStockTransfer(parsed.data.number, organization.id, user.id);
    if (!confirmed.ok) return confirmed;
    await db.insert(auditLogs).values({
      id: randomUUID(),
      organizationId: organization.id,
      userId: user.id,
      action: "CONFIRM",
      entityType: "DESKTOP_STOCK_TRANSFER",
      entityId: confirmed.entityId,
      entityNumber: parsed.data.number,
      summary: "تم تأكيد تحويل مخزني محلي وتحديث الرصيد بين المستودعات",
      metadata: { status: "CONFIRMED", stockMovement: true },
    });
    revalidatePath(`/desktop/erp/inventory/transfers/${parsed.data.number}`);
    revalidatePath("/desktop/erp/inventory/transfers");
    revalidatePath("/desktop/erp/inventory/stock");
    revalidatePath("/desktop/erp/inventory/ledger");
    return { ok: true };
  }
  if (parsed.data.type === "stockAdjustment") {
    const confirmed = confirmStockAdjustment(parsed.data.number, organization.id, user.id);
    if (!confirmed.ok) return confirmed;
    await db.insert(auditLogs).values({
      id: randomUUID(),
      organizationId: organization.id,
      userId: user.id,
      action: "CONFIRM",
      entityType: "DESKTOP_STOCK_ADJUSTMENT",
      entityId: confirmed.entityId,
      entityNumber: parsed.data.number,
      summary: "تم تأكيد تسوية مخزون محلية وتحديث الرصيد",
      metadata: { status: "CONFIRMED", stockMovement: true },
    });
    revalidatePath(`/desktop/erp/inventory/adjustments/${parsed.data.number}`);
    revalidatePath("/desktop/erp/inventory/adjustments");
    revalidatePath("/desktop/erp/inventory/stock");
    revalidatePath("/desktop/erp/inventory/ledger");
    return { ok: true };
  }
  if (parsed.data.type === "journalEntry") {
    const row = sqlite
      .prepare("SELECT id, status, total_debit, total_credit FROM desktop_journal_entries WHERE organization_id = ? AND number = ?")
      .get(organization.id, parsed.data.number) as DbRow | undefined;
    if (!row) return { ok: false, error: "Journal entry not found" };
    if (row.status !== "DRAFT") return { ok: false, error: "Only draft journal entries can be posted" };
    if (Number(row.total_debit) !== Number(row.total_credit) || Number(row.total_debit) <= 0) return { ok: false, error: "Journal entry is not balanced" };
    sqlite
      .prepare("UPDATE desktop_journal_entries SET status = 'POSTED', posted_at = ?, updated_at = ? WHERE id = ?")
      .run(Date.now(), Date.now(), String(row.id));
    await db.insert(auditLogs).values({
      id: randomUUID(),
      organizationId: organization.id,
      userId: user.id,
      action: "POST",
      entityType: "DESKTOP_JOURNAL_ENTRY",
      entityId: String(row.id),
      entityNumber: parsed.data.number,
      summary: "تم ترحيل قيد يومية يدوي محلي",
      metadata: { status: "POSTED" },
    });
    revalidatePath(`/desktop/erp/accounting/journal/${parsed.data.number}`);
    revalidatePath("/desktop/erp/accounting/journal");
    revalidatePath("/desktop/erp/accounting");
    return { ok: true };
  }

  const table =
    parsed.data.type === "purchase"
      ? "desktop_purchase_orders"
      : parsed.data.type === "purchaseInvoice"
        ? "desktop_purchase_invoices"
        : parsed.data.type === "salesInvoice"
          ? "desktop_sales_invoices"
        : "desktop_sales_orders";
  const entityType =
    parsed.data.type === "purchase"
      ? "DESKTOP_PURCHASE_ORDER"
      : parsed.data.type === "purchaseInvoice"
        ? "DESKTOP_PURCHASE_INVOICE"
        : parsed.data.type === "salesInvoice"
          ? "DESKTOP_SALES_INVOICE"
        : "DESKTOP_SALES_ORDER";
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
  revalidatePath(
    parsed.data.type === "purchaseInvoice"
      ? `/desktop/erp/purchases/invoices/${parsed.data.number}`
      : parsed.data.type === "salesInvoice"
        ? `/desktop/erp/sales/invoices/${parsed.data.number}`
      : `/desktop/erp/${parsed.data.type === "purchase" ? "purchases" : "sales"}/orders/${parsed.data.number}`,
  );
  return { ok: true };
}

// ─── Master data: Items ───────────────────────────────────────────────────────

const itemSchema = z.object({
  code: z.string().min(1).max(50),
  nameAr: z.string().min(1).max(200),
  nameEn: z.string().optional().default(""),
  sellPrice: z.coerce.number().min(0).default(0),
  minStock: z.coerce.number().min(0).default(0),
  maxStock: z.coerce.number().min(0).optional(),
  description: z.string().optional(),
  barcodes: z.array(z.string().min(1)).optional().default([]),
});

export async function createDesktopItemAction(input: unknown): Promise<DesktopDocumentActionState> {
  const parsed = itemSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "بيانات الصنف غير صحيحة" };
  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();

  const exists = sqlite
    .prepare("SELECT id FROM items WHERE organization_id = ? AND code = ?")
    .get(organization.id, parsed.data.code) as DbRow | undefined;
  if (exists) return { ok: false, error: "كود الصنف موجود بالفعل" };

  const id = randomUUID();
  await db.insert(items).values({
    id,
    organizationId: organization.id,
    code: parsed.data.code,
    nameAr: parsed.data.nameAr || null,
    nameEn: parsed.data.nameEn || null,
    sellPrice: toScaledInteger(parsed.data.sellPrice),
    minStock: toScaledInteger(parsed.data.minStock),
    maxStock: parsed.data.maxStock != null ? toScaledInteger(parsed.data.maxStock) : null,
    description: parsed.data.description || null,
    isActive: true,
  });

  for (const barcode of parsed.data.barcodes) {
    const trimmed = barcode.trim();
    if (!trimmed) continue;
    const codeId = randomUUID();
    await db.insert(itemCodes).values({
      id: codeId,
      organizationId: organization.id,
      itemId: id,
      code: trimmed,
      normalizedCode: trimmed.toUpperCase().replace(/\s+/g, ""),
      codeType: "BARCODE",
      isPrimary: false,
    });
  }

  await db.insert(auditLogs).values({
    id: randomUUID(),
    organizationId: organization.id,
    userId: user.id,
    action: "CREATE",
    entityType: "ITEM",
    entityId: id,
    entityNumber: parsed.data.code,
    summary: `تم إنشاء صنف: ${parsed.data.nameAr}`,
    metadata: { code: parsed.data.code },
  });
  revalidatePath("/desktop/erp/inventory/items");
  return { ok: true };
}

export async function updateDesktopItemAction(input: unknown): Promise<DesktopDocumentActionState> {
  const parsed = itemSchema.extend({ id: z.string().uuid() }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "بيانات الصنف غير صحيحة" };
  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();

  const existing = sqlite
    .prepare("SELECT id FROM items WHERE organization_id = ? AND id = ?")
    .get(organization.id, parsed.data.id) as DbRow | undefined;
  if (!existing) return { ok: false, error: "الصنف غير موجود" };

  await db
    .update(items)
    .set({
      nameAr: parsed.data.nameAr || null,
      nameEn: parsed.data.nameEn || null,
      sellPrice: toScaledInteger(parsed.data.sellPrice),
      minStock: toScaledInteger(parsed.data.minStock),
      maxStock: parsed.data.maxStock != null ? toScaledInteger(parsed.data.maxStock) : null,
      description: parsed.data.description || null,
    })
    .where(sql`${items.id} = ${parsed.data.id} AND ${items.organizationId} = ${organization.id}`);

  await db.insert(auditLogs).values({
    id: randomUUID(),
    organizationId: organization.id,
    userId: user.id,
    action: "UPDATE",
    entityType: "ITEM",
    entityId: parsed.data.id,
    entityNumber: parsed.data.code,
    summary: `تم تعديل صنف: ${parsed.data.nameAr}`,
    metadata: {},
  });
  revalidatePath("/desktop/erp/inventory/items");
  revalidatePath(`/desktop/erp/inventory/items/${parsed.data.code}`);
  return { ok: true };
}

// ─── Master data: Business Partners ──────────────────────────────────────────

const partnerSchema = z.object({
  code: z.string().min(1).max(50),
  nameAr: z.string().min(1).max(200),
  nameEn: z.string().optional().default(""),
  phone: z.string().optional().default(""),
  email: z.string().optional().default(""),
  taxNumber: z.string().optional().default(""),
  type: z.enum(["SUPPLIER", "CUSTOMER"]),
});

export async function createDesktopPartnerAction(input: unknown): Promise<DesktopDocumentActionState> {
  const parsed = partnerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "بيانات الجهة غير صحيحة" };
  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();

  const exists = sqlite
    .prepare("SELECT id FROM business_partners WHERE organization_id = ? AND code = ?")
    .get(organization.id, parsed.data.code) as DbRow | undefined;
  if (exists) return { ok: false, error: "كود الجهة موجود بالفعل" };

  const id = randomUUID();
  await db.insert(businessPartners).values({
    id,
    organizationId: organization.id,
    type: parsed.data.type,
    code: parsed.data.code,
    nameAr: parsed.data.nameAr,
    nameEn: parsed.data.nameEn || null,
    phone: parsed.data.phone || null,
    email: parsed.data.email || null,
    taxNumber: parsed.data.taxNumber || null,
    isActive: true,
  });

  await db.insert(auditLogs).values({
    id: randomUUID(),
    organizationId: organization.id,
    userId: user.id,
    action: "CREATE",
    entityType: "BUSINESS_PARTNER",
    entityId: id,
    entityNumber: parsed.data.code,
    summary: `تم إنشاء ${parsed.data.type === "SUPPLIER" ? "مورد" : "عميل"}: ${parsed.data.nameAr}`,
    metadata: { type: parsed.data.type, code: parsed.data.code },
  });
  revalidatePath("/desktop/erp/purchases");
  revalidatePath("/desktop/erp/sales");
  return { ok: true };
}

export async function updateDesktopPartnerAction(input: unknown): Promise<DesktopDocumentActionState> {
  const parsed = partnerSchema.extend({ id: z.string().uuid() }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "بيانات الجهة غير صحيحة" };
  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();

  const existing = sqlite
    .prepare("SELECT id FROM business_partners WHERE organization_id = ? AND id = ?")
    .get(organization.id, parsed.data.id) as DbRow | undefined;
  if (!existing) return { ok: false, error: "الجهة غير موجودة" };

  await db
    .update(businessPartners)
    .set({
      nameAr: parsed.data.nameAr,
      nameEn: parsed.data.nameEn || null,
      phone: parsed.data.phone || null,
      email: parsed.data.email || null,
      taxNumber: parsed.data.taxNumber || null,
    })
    .where(sql`${businessPartners.id} = ${parsed.data.id} AND ${businessPartners.organizationId} = ${organization.id}`);

  await db.insert(auditLogs).values({
    id: randomUUID(),
    organizationId: organization.id,
    userId: user.id,
    action: "UPDATE",
    entityType: "BUSINESS_PARTNER",
    entityId: parsed.data.id,
    entityNumber: parsed.data.code,
    summary: `تم تعديل ${parsed.data.type === "SUPPLIER" ? "مورد" : "عميل"}: ${parsed.data.nameAr}`,
    metadata: {},
  });
  revalidatePath("/desktop/erp/purchases");
  revalidatePath("/desktop/erp/sales");
  return { ok: true };
}

// ─── Master data: Warehouses ──────────────────────────────────────────────────

const warehouseSchema = z.object({
  code: z.string().min(1).max(50),
  nameAr: z.string().min(1).max(200),
  location: z.string().optional().default(""),
});

export async function createDesktopWarehouseAction(input: unknown): Promise<DesktopDocumentActionState> {
  const parsed = warehouseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "بيانات المستودع غير صحيحة" };
  const { user, organization } = await requireDesktopContext();
  const { sqlite, db } = getDesktopDrizzle();

  const exists = sqlite
    .prepare("SELECT id FROM warehouses WHERE organization_id = ? AND code = ?")
    .get(organization.id, parsed.data.code) as DbRow | undefined;
  if (exists) return { ok: false, error: "كود المستودع موجود بالفعل" };

  const id = randomUUID();
  await db.insert(warehouses).values({
    id,
    organizationId: organization.id,
    code: parsed.data.code,
    nameAr: parsed.data.nameAr,
    location: parsed.data.location || null,
    isActive: true,
  });

  await db.insert(auditLogs).values({
    id: randomUUID(),
    organizationId: organization.id,
    userId: user.id,
    action: "CREATE",
    entityType: "WAREHOUSE",
    entityId: id,
    entityNumber: parsed.data.code,
    summary: `تم إنشاء مستودع: ${parsed.data.nameAr}`,
    metadata: { code: parsed.data.code },
  });
  revalidatePath("/desktop/erp/inventory/warehouses");
  revalidatePath("/desktop/erp/inventory");
  return { ok: true };
}
