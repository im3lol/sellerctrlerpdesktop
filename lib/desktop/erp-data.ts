import { eq, sql } from "drizzle-orm";
import {
  businessPartners,
  desktopPurchaseOrderLines,
  desktopPurchaseOrders,
  desktopSalesOrderLines,
  desktopSalesOrders,
  itemBalances,
  itemCodes,
  items,
  organizationMembers,
  organizations,
  warehouses,
} from "@/db/desktop-schema";
import { getDesktopDrizzle } from "@/lib/desktop/db";
import { fromScaledInteger } from "@/lib/desktop/scaled-number";

const toNumber = (value: number | null | undefined) => Number(fromScaledInteger(value ?? 0));

export type DesktopItemOption = {
  id: string;
  code: string;
  name: string;
  sellPrice: number;
  codes: string[];
  stock: { warehouseId: string; warehouseName: string; quantity: number; avgCost: number }[];
};

export type DesktopOrderLineView = {
  itemCode: string;
  itemName: string;
  warehouseName?: string;
  externalCodes: string[];
  quantity: number;
  availableQuantity: number;
  lastPrice: number;
  unitPrice: number;
  shippingPerUnit?: number;
  discountPerUnit?: number;
  discountAmount?: number;
  taxAmount: number;
  lineTotal: number;
};

export async function getDesktopActiveOrganization(userId: string) {
  const { db } = getDesktopDrizzle();
  const [organization] = await db
    .select({ id: organizations.id, nameAr: organizations.nameAr })
    .from(organizations)
    .innerJoin(organizationMembers, eq(organizationMembers.organizationId, organizations.id))
    .where(eq(organizationMembers.userId, userId))
    .limit(1);
  return organization ?? null;
}

export async function getDesktopErpDraftData(organizationId: string) {
  const { db } = getDesktopDrizzle();
  const [partners, warehouseRows, itemRows] = await Promise.all([
    db
      .select({
        id: businessPartners.id,
        type: businessPartners.type,
        code: businessPartners.code,
        nameAr: businessPartners.nameAr,
      })
      .from(businessPartners)
      .where(eq(businessPartners.organizationId, organizationId)),
    db
      .select({ id: warehouses.id, code: warehouses.code, nameAr: warehouses.nameAr })
      .from(warehouses)
      .where(eq(warehouses.organizationId, organizationId)),
    db
      .select({
        id: items.id,
        code: items.code,
        nameAr: items.nameAr,
        nameEn: items.nameEn,
        sellPrice: items.sellPrice,
      })
      .from(items)
      .where(eq(items.organizationId, organizationId)),
  ]);

  const codeRows = await db
    .select({ itemId: itemCodes.itemId, code: itemCodes.code })
    .from(itemCodes)
    .where(eq(itemCodes.organizationId, organizationId));

  const balanceRows = await db
    .select({
      itemId: itemBalances.itemId,
      warehouseId: itemBalances.warehouseId,
      warehouseName: warehouses.nameAr,
      quantity: itemBalances.quantity,
      avgCost: itemBalances.avgCost,
    })
    .from(itemBalances)
    .innerJoin(warehouses, eq(warehouses.id, itemBalances.warehouseId));

  const codesByItem = new Map<string, string[]>();
  for (const row of codeRows) {
    const list = codesByItem.get(row.itemId) ?? [];
    list.push(row.code);
    codesByItem.set(row.itemId, list);
  }

  const stockByItem = new Map<string, DesktopItemOption["stock"]>();
  for (const row of balanceRows) {
    const list = stockByItem.get(row.itemId) ?? [];
    list.push({
      warehouseId: row.warehouseId,
      warehouseName: row.warehouseName,
      quantity: toNumber(row.quantity),
      avgCost: toNumber(row.avgCost),
    });
    stockByItem.set(row.itemId, list);
  }

  return {
    suppliers: partners.filter((partner) => partner.type === "SUPPLIER"),
    customers: partners.filter((partner) => partner.type === "CUSTOMER"),
    warehouses: warehouseRows,
    items: itemRows.map((item): DesktopItemOption => ({
      id: item.id,
      code: item.code,
      name: item.nameAr ?? item.nameEn ?? item.code,
      sellPrice: toNumber(item.sellPrice),
      codes: codesByItem.get(item.id) ?? [],
      stock: stockByItem.get(item.id) ?? [],
    })),
  };
}

export async function listDesktopPurchaseOrders(organizationId: string) {
  return getDesktopDrizzle().db
    .select({
      number: desktopPurchaseOrders.number,
      orderDate: desktopPurchaseOrders.orderDate,
      status: desktopPurchaseOrders.status,
      supplierName: businessPartners.nameAr,
      grandTotal: desktopPurchaseOrders.grandTotal,
    })
    .from(desktopPurchaseOrders)
    .innerJoin(businessPartners, eq(businessPartners.id, desktopPurchaseOrders.supplierId))
    .where(eq(desktopPurchaseOrders.organizationId, organizationId))
    .orderBy(sql`${desktopPurchaseOrders.createdAt} DESC`);
}

export async function listDesktopSalesOrders(organizationId: string) {
  return getDesktopDrizzle().db
    .select({
      number: desktopSalesOrders.number,
      orderDate: desktopSalesOrders.orderDate,
      status: desktopSalesOrders.status,
      customerName: businessPartners.nameAr,
      grandTotal: desktopSalesOrders.grandTotal,
    })
    .from(desktopSalesOrders)
    .innerJoin(businessPartners, eq(businessPartners.id, desktopSalesOrders.customerId))
    .where(eq(desktopSalesOrders.organizationId, organizationId))
    .orderBy(sql`${desktopSalesOrders.createdAt} DESC`);
}

export async function getDesktopPurchaseOrder(organizationId: string, number: string) {
  const { db } = getDesktopDrizzle();
  const [order] = await db
    .select({
      id: desktopPurchaseOrders.id,
      number: desktopPurchaseOrders.number,
      orderDate: desktopPurchaseOrders.orderDate,
      status: desktopPurchaseOrders.status,
      supplierName: businessPartners.nameAr,
      warehouseName: warehouses.nameAr,
      subtotal: desktopPurchaseOrders.subtotal,
      shippingTotal: desktopPurchaseOrders.shippingTotal,
      discountTotal: desktopPurchaseOrders.discountTotal,
      taxTotal: desktopPurchaseOrders.taxTotal,
      grandTotal: desktopPurchaseOrders.grandTotal,
      notes: desktopPurchaseOrders.notes,
    })
    .from(desktopPurchaseOrders)
    .innerJoin(businessPartners, eq(businessPartners.id, desktopPurchaseOrders.supplierId))
    .innerJoin(warehouses, eq(warehouses.id, desktopPurchaseOrders.warehouseId))
    .where(sql`${desktopPurchaseOrders.organizationId} = ${organizationId} AND ${desktopPurchaseOrders.number} = ${number}`)
    .limit(1);
  if (!order) return null;

  const lines = await db
    .select({
      itemCode: desktopPurchaseOrderLines.itemCode,
      itemName: items.nameAr,
      externalCodes: desktopPurchaseOrderLines.externalCodes,
      quantity: desktopPurchaseOrderLines.quantity,
      availableQuantity: desktopPurchaseOrderLines.availableQuantity,
      lastPrice: desktopPurchaseOrderLines.lastPurchasePrice,
      unitPrice: desktopPurchaseOrderLines.unitPrice,
      shippingPerUnit: desktopPurchaseOrderLines.shippingPerUnit,
      discountPerUnit: desktopPurchaseOrderLines.discountPerUnit,
      taxAmount: desktopPurchaseOrderLines.taxAmount,
      lineTotal: desktopPurchaseOrderLines.lineTotal,
    })
    .from(desktopPurchaseOrderLines)
    .innerJoin(items, eq(items.id, desktopPurchaseOrderLines.itemId))
    .where(eq(desktopPurchaseOrderLines.purchaseOrderId, order.id));

  return {
    ...order,
    subtotal: toNumber(order.subtotal),
    shippingTotal: toNumber(order.shippingTotal),
    discountTotal: toNumber(order.discountTotal),
    taxTotal: toNumber(order.taxTotal),
    grandTotal: toNumber(order.grandTotal),
    lines: lines.map((line): DesktopOrderLineView => ({
      ...line,
      itemName: line.itemName ?? line.itemCode,
      quantity: toNumber(line.quantity),
      availableQuantity: toNumber(line.availableQuantity),
      lastPrice: toNumber(line.lastPrice),
      unitPrice: toNumber(line.unitPrice),
      shippingPerUnit: toNumber(line.shippingPerUnit),
      discountPerUnit: toNumber(line.discountPerUnit),
      taxAmount: toNumber(line.taxAmount),
      lineTotal: toNumber(line.lineTotal),
    })),
  };
}

export async function getDesktopSalesOrder(organizationId: string, number: string) {
  const { db } = getDesktopDrizzle();
  const [order] = await db
    .select({
      id: desktopSalesOrders.id,
      number: desktopSalesOrders.number,
      orderDate: desktopSalesOrders.orderDate,
      status: desktopSalesOrders.status,
      customerName: businessPartners.nameAr,
      subtotal: desktopSalesOrders.subtotal,
      discountTotal: desktopSalesOrders.discountTotal,
      taxTotal: desktopSalesOrders.taxTotal,
      grandTotal: desktopSalesOrders.grandTotal,
      notes: desktopSalesOrders.notes,
    })
    .from(desktopSalesOrders)
    .innerJoin(businessPartners, eq(businessPartners.id, desktopSalesOrders.customerId))
    .where(sql`${desktopSalesOrders.organizationId} = ${organizationId} AND ${desktopSalesOrders.number} = ${number}`)
    .limit(1);
  if (!order) return null;

  const lines = await db
    .select({
      itemCode: desktopSalesOrderLines.itemCode,
      itemName: items.nameAr,
      warehouseName: warehouses.nameAr,
      externalCodes: desktopSalesOrderLines.externalCodes,
      quantity: desktopSalesOrderLines.quantity,
      availableQuantity: desktopSalesOrderLines.availableQuantity,
      lastPrice: desktopSalesOrderLines.lastSalesPrice,
      unitPrice: desktopSalesOrderLines.unitPrice,
      discountAmount: desktopSalesOrderLines.discountAmount,
      taxAmount: desktopSalesOrderLines.taxAmount,
      lineTotal: desktopSalesOrderLines.lineTotal,
    })
    .from(desktopSalesOrderLines)
    .innerJoin(items, eq(items.id, desktopSalesOrderLines.itemId))
    .innerJoin(warehouses, eq(warehouses.id, desktopSalesOrderLines.warehouseId))
    .where(eq(desktopSalesOrderLines.salesOrderId, order.id));

  return {
    ...order,
    subtotal: toNumber(order.subtotal),
    discountTotal: toNumber(order.discountTotal),
    taxTotal: toNumber(order.taxTotal),
    grandTotal: toNumber(order.grandTotal),
    lines: lines.map((line): DesktopOrderLineView => ({
      ...line,
      itemName: line.itemName ?? line.itemCode,
      quantity: toNumber(line.quantity),
      availableQuantity: toNumber(line.availableQuantity),
      lastPrice: toNumber(line.lastPrice),
      unitPrice: toNumber(line.unitPrice),
      discountAmount: toNumber(line.discountAmount),
      taxAmount: toNumber(line.taxAmount),
      lineTotal: toNumber(line.lineTotal),
    })),
  };
}
