import { eq, sql } from "drizzle-orm";
import {
  businessPartners,
  desktopAccounts,
  desktopCustomerReceipts,
  desktopJournalEntries,
  desktopJournalEntryLines,
  desktopPurchaseInvoiceLines,
  desktopPurchaseInvoices,
  desktopPurchaseReturnLines,
  desktopPurchaseReturns,
  desktopPurchaseReceiptLines,
  desktopPurchaseReceipts,
  desktopPurchaseOrderLines,
  desktopPurchaseOrders,
  desktopSalesOrderLines,
  desktopSalesOrders,
  desktopSalesDeliveryLines,
  desktopSalesDeliveries,
  desktopSalesInvoiceLines,
  desktopSalesInvoices,
  desktopSalesReturnLines,
  desktopSalesReturns,
  desktopStockAdjustmentLines,
  desktopStockAdjustments,
  desktopStockMovements,
  desktopStockTransferLines,
  desktopStockTransfers,
  desktopSupplierPayments,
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

export type DesktopPurchaseReceiptDraftOrder = {
  id: string;
  number: string;
  supplierName: string;
  warehouseId: string;
  warehouseName: string;
  lines: {
    id: string;
    itemId: string;
    itemCode: string;
    itemName: string;
    externalCodes: string[];
    orderedQuantity: number;
    previouslyReceivedQuantity: number;
    remainingQuantity: number;
    availableQuantity: number;
    unitCost: number;
  }[];
};

export type DesktopPurchaseInvoiceDraftReceipt = {
  id: string;
  number: string;
  orderNumber: string;
  supplierName: string;
  receiptDate: string;
  lines: {
    id: string;
    itemId: string;
    itemCode: string;
    itemName: string;
    externalCodes: string[];
    quantity: number;
    unitPrice: number;
    discountAmount: number;
    taxAmount: number;
    lineTotal: number;
  }[];
};

export type DesktopSupplierPaymentDraftInvoice = {
  id: string;
  number: string;
  supplierName: string;
  invoiceDate: string;
  grandTotal: number;
  paidAmount: number;
  remainingAmount: number;
};

export type DesktopPurchaseReturnDraftInvoice = {
  id: string;
  number: string;
  receiptNumber: string;
  supplierName: string;
  invoiceDate: string;
  lines: {
    id: string;
    itemId: string;
    warehouseId: string;
    warehouseName: string;
    itemCode: string;
    itemName: string;
    externalCodes: string[];
    invoicedQuantity: number;
    previouslyReturnedQuantity: number;
    remainingQuantity: number;
    availableQuantity: number;
    unitPrice: number;
    unitCost: number;
  }[];
};

export type DesktopCustomerReceiptDraftInvoice = {
  id: string;
  number: string;
  customerName: string;
  invoiceDate: string;
  grandTotal: number;
  receivedAmount: number;
  remainingAmount: number;
};

export type DesktopSalesDeliveryDraftOrder = {
  id: string;
  number: string;
  customerName: string;
  lines: {
    id: string;
    itemId: string;
    warehouseId: string;
    warehouseName: string;
    itemCode: string;
    itemName: string;
    externalCodes: string[];
    orderedQuantity: number;
    previouslyDeliveredQuantity: number;
    remainingQuantity: number;
    availableQuantity: number;
    unitCost: number;
  }[];
};

export type DesktopSalesInvoiceDraftDelivery = {
  id: string;
  number: string;
  orderNumber: string;
  customerName: string;
  deliveryDate: string;
  lines: {
    id: string;
    itemId: string;
    itemCode: string;
    itemName: string;
    externalCodes: string[];
    quantity: number;
    unitPrice: number;
    discountAmount: number;
    taxAmount: number;
    lineTotal: number;
  }[];
};

export type DesktopSalesReturnDraftInvoice = {
  id: string;
  number: string;
  deliveryNumber: string;
  customerName: string;
  invoiceDate: string;
  lines: {
    id: string;
    itemId: string;
    warehouseId: string;
    warehouseName: string;
    itemCode: string;
    itemName: string;
    externalCodes: string[];
    invoicedQuantity: number;
    previouslyReturnedQuantity: number;
    remainingQuantity: number;
    unitPrice: number;
    unitCost: number;
  }[];
};

export type DesktopStockBalanceRow = {
  itemCode: string;
  itemName: string;
  warehouseName: string;
  quantity: number;
  avgCost: number;
  value: number;
  minStock: number;
  status: "OK" | "LOW" | "OUT";
};

export type DesktopStockMovementRow = {
  createdAt: number;
  itemCode: string;
  itemName: string;
  warehouseName: string;
  direction: string;
  quantity: number;
  unitCost: number;
  valueChange: number;
  sourceType: string;
  sourceNumber: string;
};

export type DesktopStockTransferRow = {
  number: string;
  transferDate: string;
  status: string;
  totalQuantity: number;
  totalValue: number;
};

export type DesktopStockTransferDetail = {
  number: string;
  transferDate: string;
  status: string;
  totalQuantity: number;
  totalValue: number;
  notes: string | null;
  lines: {
    itemCode: string;
    itemName: string;
    fromWarehouseName: string;
    toWarehouseName: string;
    externalCodes: string[];
    quantity: number;
    availableQuantity: number;
    unitCost: number;
    lineValue: number;
  }[];
};

export type DesktopStockAdjustmentRow = {
  number: string;
  adjustmentDate: string;
  status: string;
  reason: string;
  totalValue: number;
};

export type DesktopStockAdjustmentDetail = {
  number: string;
  adjustmentDate: string;
  status: string;
  reason: string;
  notes: string | null;
  totalValue: number;
  lines: {
    itemCode: string;
    itemName: string;
    warehouseName: string;
    externalCodes: string[];
    mode: string;
    enteredValue: number;
    availableQuantity: number;
    deltaQuantity: number;
    unitCost: number;
    lineValue: number;
  }[];
};

export type DesktopReorderAlertRow = {
  itemCode: string;
  itemName: string;
  onHand: number;
  minStock: number;
  maxStock: number | null;
  suggestedQuantity: number;
  status: "OUT" | "LOW";
};

export type DesktopInventoryItemRow = {
  code: string;
  name: string;
  sellPrice: number;
  minStock: number;
  maxStock: number | null;
  codeCount: number;
  onHand: number;
  stockValue: number;
  isActive: boolean;
};

export type DesktopInventoryItemDetail = {
  id: string;
  code: string;
  nameAr: string | null;
  nameEn: string | null;
  sellPrice: number;
  minStock: number;
  maxStock: number | null;
  description: string | null;
  image: string | null;
  isActive: boolean;
  codes: { codeType: string; code: string; isPrimary: boolean }[];
  stock: { warehouseName: string; quantity: number; avgCost: number; value: number }[];
  totalQuantity: number;
  totalValue: number;
};

export type DesktopAccountingOverview = {
  salesInvoicesTotal: number;
  purchaseInvoicesTotal: number;
  salesReturnsTotal: number;
  purchaseReturnsTotal: number;
  customerReceiptsTotal: number;
  supplierPaymentsTotal: number;
  accountsReceivable: number;
  accountsPayable: number;
  inventoryValue: number;
  netRevenue: number;
  netPurchases: number;
  cashNet: number;
  documents: {
    number: string;
    date: string;
    type: string;
    party: string;
    status: string;
    amount: number;
    href: string;
  }[];
};

export type DesktopAccountOption = {
  id: string;
  code: string;
  nameAr: string;
  type: string;
};

export type DesktopChartAccountRow = DesktopAccountOption & {
  isActive: boolean;
  totalDebit: number;
  totalCredit: number;
  balance: number;
};

export type DesktopJournalEntryRow = {
  number: string;
  entryDate: string;
  status: string;
  memo: string | null;
  sourceType: string;
  sourceNumber: string | null;
  totalDebit: number;
  totalCredit: number;
};

export type DesktopJournalEntryDetail = DesktopJournalEntryRow & {
  lines: {
    accountCode: string;
    accountName: string;
    accountType: string;
    description: string | null;
    debit: number;
    credit: number;
  }[];
};

export type DesktopAccountingLedgerRow = {
  accountCode: string;
  accountName: string;
  accountType: string;
  totalDebit: number;
  totalCredit: number;
  balance: number;
  normalBalance: "DEBIT" | "CREDIT";
};

const DEFAULT_DESKTOP_ACCOUNTS = [
  { code: "1000", nameAr: "النقدية والبنوك", type: "ASSET" },
  { code: "1100", nameAr: "العملاء", type: "ASSET" },
  { code: "1200", nameAr: "المخزون", type: "ASSET" },
  { code: "2000", nameAr: "الموردون", type: "LIABILITY" },
  { code: "2100", nameAr: "ضريبة القيمة المضافة", type: "LIABILITY" },
  { code: "3000", nameAr: "رأس المال", type: "EQUITY" },
  { code: "4000", nameAr: "إيرادات المبيعات", type: "REVENUE" },
  { code: "5000", nameAr: "تكلفة البضاعة المباعة", type: "EXPENSE" },
  { code: "5100", nameAr: "مشتريات ومصروفات تشغيلية", type: "EXPENSE" },
];

async function ensureDesktopDefaultAccounts(organizationId: string) {
  const { db } = getDesktopDrizzle();
  const existing = await db
    .select({ id: desktopAccounts.id })
    .from(desktopAccounts)
    .where(eq(desktopAccounts.organizationId, organizationId))
    .limit(1);
  if (existing.length) return;
  await db.insert(desktopAccounts).values(
    DEFAULT_DESKTOP_ACCOUNTS.map((account) => ({
      organizationId,
      ...account,
    })),
  );
}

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

export async function getDesktopJournalDraftData(organizationId: string) {
  await ensureDesktopDefaultAccounts(organizationId);
  const accounts = await getDesktopDrizzle().db
    .select({
      id: desktopAccounts.id,
      code: desktopAccounts.code,
      nameAr: desktopAccounts.nameAr,
      type: desktopAccounts.type,
    })
    .from(desktopAccounts)
    .where(sql`${desktopAccounts.organizationId} = ${organizationId} AND ${desktopAccounts.isActive} = 1`)
    .orderBy(sql`${desktopAccounts.code} ASC`);
  return { accounts } satisfies { accounts: DesktopAccountOption[] };
}

export async function listDesktopChartAccounts(organizationId: string): Promise<DesktopChartAccountRow[]> {
  await ensureDesktopDefaultAccounts(organizationId);
  const rows = await getDesktopDrizzle().db
    .select({
      id: desktopAccounts.id,
      code: desktopAccounts.code,
      nameAr: desktopAccounts.nameAr,
      type: desktopAccounts.type,
      isActive: desktopAccounts.isActive,
      totalDebit: sql<number>`COALESCE(SUM(CASE WHEN ${desktopJournalEntries.status} = 'POSTED' THEN ${desktopJournalEntryLines.debit} ELSE 0 END), 0)`,
      totalCredit: sql<number>`COALESCE(SUM(CASE WHEN ${desktopJournalEntries.status} = 'POSTED' THEN ${desktopJournalEntryLines.credit} ELSE 0 END), 0)`,
    })
    .from(desktopAccounts)
    .leftJoin(desktopJournalEntryLines, eq(desktopJournalEntryLines.accountId, desktopAccounts.id))
    .leftJoin(desktopJournalEntries, eq(desktopJournalEntries.id, desktopJournalEntryLines.journalEntryId))
    .where(eq(desktopAccounts.organizationId, organizationId))
    .groupBy(desktopAccounts.id)
    .orderBy(sql`${desktopAccounts.code} ASC`);
  return rows.map((row) => {
    const totalDebit = toNumber(row.totalDebit);
    const totalCredit = toNumber(row.totalCredit);
    const normalDebit = ["ASSET", "EXPENSE"].includes(row.type);
    return {
      id: row.id,
      code: row.code,
      nameAr: row.nameAr,
      type: row.type,
      isActive: Boolean(row.isActive),
      totalDebit,
      totalCredit,
      balance: normalDebit ? totalDebit - totalCredit : totalCredit - totalDebit,
    };
  });
}

export async function listDesktopJournalEntries(organizationId: string): Promise<DesktopJournalEntryRow[]> {
  const rows = await getDesktopDrizzle().db
    .select({
      number: desktopJournalEntries.number,
      entryDate: desktopJournalEntries.entryDate,
      status: desktopJournalEntries.status,
      memo: desktopJournalEntries.memo,
      sourceType: desktopJournalEntries.sourceType,
      sourceNumber: desktopJournalEntries.sourceNumber,
      totalDebit: desktopJournalEntries.totalDebit,
      totalCredit: desktopJournalEntries.totalCredit,
    })
    .from(desktopJournalEntries)
    .where(eq(desktopJournalEntries.organizationId, organizationId))
    .orderBy(sql`${desktopJournalEntries.createdAt} DESC`);
  return rows.map((row) => ({
    ...row,
    totalDebit: toNumber(row.totalDebit),
    totalCredit: toNumber(row.totalCredit),
  }));
}

export async function getDesktopJournalEntry(organizationId: string, number: string): Promise<DesktopJournalEntryDetail | null> {
  const { db } = getDesktopDrizzle();
  const [entry] = await db
    .select({
      id: desktopJournalEntries.id,
      number: desktopJournalEntries.number,
      entryDate: desktopJournalEntries.entryDate,
      status: desktopJournalEntries.status,
      memo: desktopJournalEntries.memo,
      sourceType: desktopJournalEntries.sourceType,
      sourceNumber: desktopJournalEntries.sourceNumber,
      totalDebit: desktopJournalEntries.totalDebit,
      totalCredit: desktopJournalEntries.totalCredit,
    })
    .from(desktopJournalEntries)
    .where(sql`${desktopJournalEntries.organizationId} = ${organizationId} AND ${desktopJournalEntries.number} = ${number}`)
    .limit(1);
  if (!entry) return null;

  const lines = await db
    .select({
      accountCode: desktopAccounts.code,
      accountName: desktopAccounts.nameAr,
      accountType: desktopAccounts.type,
      description: desktopJournalEntryLines.description,
      debit: desktopJournalEntryLines.debit,
      credit: desktopJournalEntryLines.credit,
    })
    .from(desktopJournalEntryLines)
    .innerJoin(desktopAccounts, eq(desktopAccounts.id, desktopJournalEntryLines.accountId))
    .where(eq(desktopJournalEntryLines.journalEntryId, entry.id))
    .orderBy(sql`${desktopJournalEntryLines.createdAt} ASC`);

  return {
    number: entry.number,
    entryDate: entry.entryDate,
    status: entry.status,
    memo: entry.memo,
    sourceType: entry.sourceType,
    sourceNumber: entry.sourceNumber,
    totalDebit: toNumber(entry.totalDebit),
    totalCredit: toNumber(entry.totalCredit),
    lines: lines.map((line) => ({
      ...line,
      debit: toNumber(line.debit),
      credit: toNumber(line.credit),
    })),
  };
}

export async function listDesktopAccountingLedger(organizationId: string): Promise<DesktopAccountingLedgerRow[]> {
  await ensureDesktopDefaultAccounts(organizationId);
  const rows = await getDesktopDrizzle().db
    .select({
      accountCode: desktopAccounts.code,
      accountName: desktopAccounts.nameAr,
      accountType: desktopAccounts.type,
      totalDebit: sql<number>`COALESCE(SUM(CASE WHEN ${desktopJournalEntries.status} = 'POSTED' THEN ${desktopJournalEntryLines.debit} ELSE 0 END), 0)`,
      totalCredit: sql<number>`COALESCE(SUM(CASE WHEN ${desktopJournalEntries.status} = 'POSTED' THEN ${desktopJournalEntryLines.credit} ELSE 0 END), 0)`,
    })
    .from(desktopAccounts)
    .leftJoin(desktopJournalEntryLines, eq(desktopJournalEntryLines.accountId, desktopAccounts.id))
    .leftJoin(desktopJournalEntries, eq(desktopJournalEntries.id, desktopJournalEntryLines.journalEntryId))
    .where(eq(desktopAccounts.organizationId, organizationId))
    .groupBy(desktopAccounts.id)
    .orderBy(sql`${desktopAccounts.code} ASC`);

  return rows.map((row) => {
    const totalDebit = toNumber(row.totalDebit);
    const totalCredit = toNumber(row.totalCredit);
    const normalBalance = ["ASSET", "EXPENSE"].includes(row.accountType) ? "DEBIT" : "CREDIT";
    const balance = normalBalance === "DEBIT" ? totalDebit - totalCredit : totalCredit - totalDebit;
    return {
      accountCode: row.accountCode,
      accountName: row.accountName,
      accountType: row.accountType,
      totalDebit,
      totalCredit,
      balance,
      normalBalance,
    };
  });
}

export async function getDesktopAccountingOverview(organizationId: string): Promise<DesktopAccountingOverview> {
  const [
    salesInvoices,
    purchaseInvoices,
    salesReturns,
    purchaseReturns,
    customerReceipts,
    supplierPayments,
    stockBalances,
  ] = await Promise.all([
    listDesktopSalesInvoices(organizationId),
    listDesktopPurchaseInvoices(organizationId),
    listDesktopSalesReturns(organizationId),
    listDesktopPurchaseReturns(organizationId),
    listDesktopCustomerReceipts(organizationId),
    listDesktopSupplierPayments(organizationId),
    listDesktopStockBalances(organizationId),
  ]);

  const confirmedSalesInvoices = salesInvoices.filter((row) => row.status === "CONFIRMED");
  const confirmedPurchaseInvoices = purchaseInvoices.filter((row) => row.status === "CONFIRMED");
  const confirmedSalesReturns = salesReturns.filter((row) => row.status === "CONFIRMED");
  const confirmedPurchaseReturns = purchaseReturns.filter((row) => row.status === "CONFIRMED");
  const confirmedCustomerReceipts = customerReceipts.filter((row) => row.status === "CONFIRMED");
  const confirmedSupplierPayments = supplierPayments.filter((row) => row.status === "CONFIRMED");

  const salesInvoicesTotal = confirmedSalesInvoices.reduce((sum, row) => sum + toNumber(row.grandTotal), 0);
  const purchaseInvoicesTotal = confirmedPurchaseInvoices.reduce((sum, row) => sum + toNumber(row.grandTotal), 0);
  const salesReturnsTotal = confirmedSalesReturns.reduce((sum, row) => sum + toNumber(row.grandTotal), 0);
  const purchaseReturnsTotal = confirmedPurchaseReturns.reduce((sum, row) => sum + toNumber(row.grandTotal), 0);
  const customerReceiptsTotal = confirmedCustomerReceipts.reduce((sum, row) => sum + toNumber(row.amount), 0);
  const supplierPaymentsTotal = confirmedSupplierPayments.reduce((sum, row) => sum + toNumber(row.amount), 0);
  const inventoryValue = stockBalances.reduce((sum, row) => sum + row.value, 0);

  const documents = [
    ...salesInvoices.map((row) => ({
      number: row.number,
      date: row.invoiceDate,
      type: "فاتورة بيع",
      party: row.customerName,
      status: `${row.status} / ${row.paymentStatus}`,
      amount: toNumber(row.grandTotal),
      href: `/desktop/erp/sales/invoices/${row.number}`,
    })),
    ...purchaseInvoices.map((row) => ({
      number: row.number,
      date: row.invoiceDate,
      type: "فاتورة شراء",
      party: row.supplierName,
      status: `${row.status} / ${row.paymentStatus}`,
      amount: toNumber(row.grandTotal),
      href: `/desktop/erp/purchases/invoices/${row.number}`,
    })),
    ...customerReceipts.map((row) => ({
      number: row.number,
      date: row.receiptDate,
      type: "سند تحصيل",
      party: row.customerName,
      status: row.status,
      amount: toNumber(row.amount),
      href: "/desktop/erp/sales/receipts",
    })),
    ...supplierPayments.map((row) => ({
      number: row.number,
      date: row.paymentDate,
      type: "سند دفع",
      party: row.supplierName,
      status: row.status,
      amount: toNumber(row.amount),
      href: "/desktop/erp/purchases/payments",
    })),
    ...salesReturns.map((row) => ({
      number: row.number,
      date: row.returnDate,
      type: "مرتجع بيع",
      party: row.customerName,
      status: row.status,
      amount: toNumber(row.grandTotal),
      href: `/desktop/erp/sales/returns/${row.number}`,
    })),
    ...purchaseReturns.map((row) => ({
      number: row.number,
      date: row.returnDate,
      type: "مرتجع شراء",
      party: row.supplierName,
      status: row.status,
      amount: toNumber(row.grandTotal),
      href: `/desktop/erp/purchases/returns/${row.number}`,
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date) || b.number.localeCompare(a.number))
    .slice(0, 8);

  return {
    salesInvoicesTotal,
    purchaseInvoicesTotal,
    salesReturnsTotal,
    purchaseReturnsTotal,
    customerReceiptsTotal,
    supplierPaymentsTotal,
    accountsReceivable: Math.max(0, salesInvoicesTotal - salesReturnsTotal - customerReceiptsTotal),
    accountsPayable: Math.max(0, purchaseInvoicesTotal - purchaseReturnsTotal - supplierPaymentsTotal),
    inventoryValue,
    netRevenue: salesInvoicesTotal - salesReturnsTotal,
    netPurchases: purchaseInvoicesTotal - purchaseReturnsTotal,
    cashNet: customerReceiptsTotal - supplierPaymentsTotal,
    documents,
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

export async function getDesktopPurchaseReceiptDraftData(organizationId: string) {
  const { db } = getDesktopDrizzle();
  const orderRows = await db
    .select({
      id: desktopPurchaseOrders.id,
      number: desktopPurchaseOrders.number,
      supplierName: businessPartners.nameAr,
      warehouseId: desktopPurchaseOrders.warehouseId,
      warehouseName: warehouses.nameAr,
    })
    .from(desktopPurchaseOrders)
    .innerJoin(businessPartners, eq(businessPartners.id, desktopPurchaseOrders.supplierId))
    .innerJoin(warehouses, eq(warehouses.id, desktopPurchaseOrders.warehouseId))
    .where(sql`${desktopPurchaseOrders.organizationId} = ${organizationId} AND ${desktopPurchaseOrders.status} = 'CONFIRMED'`)
    .orderBy(sql`${desktopPurchaseOrders.createdAt} DESC`);

  const lineRows = await db
    .select({
      id: desktopPurchaseOrderLines.id,
      purchaseOrderId: desktopPurchaseOrderLines.purchaseOrderId,
      itemId: desktopPurchaseOrderLines.itemId,
      itemCode: desktopPurchaseOrderLines.itemCode,
      itemName: items.nameAr,
      externalCodes: desktopPurchaseOrderLines.externalCodes,
      orderedQuantity: desktopPurchaseOrderLines.quantity,
      unitCost: desktopPurchaseOrderLines.unitPrice,
      warehouseId: desktopPurchaseOrders.warehouseId,
    })
    .from(desktopPurchaseOrderLines)
    .innerJoin(desktopPurchaseOrders, eq(desktopPurchaseOrders.id, desktopPurchaseOrderLines.purchaseOrderId))
    .innerJoin(items, eq(items.id, desktopPurchaseOrderLines.itemId))
    .where(sql`${desktopPurchaseOrders.organizationId} = ${organizationId} AND ${desktopPurchaseOrders.status} = 'CONFIRMED'`);

  const receivedRows = await db
    .select({
      purchaseOrderLineId: desktopPurchaseReceiptLines.purchaseOrderLineId,
      quantity: sql<number>`COALESCE(SUM(${desktopPurchaseReceiptLines.receivedQuantity}), 0)`,
    })
    .from(desktopPurchaseReceiptLines)
    .innerJoin(desktopPurchaseReceipts, eq(desktopPurchaseReceipts.id, desktopPurchaseReceiptLines.purchaseReceiptId))
    .where(sql`${desktopPurchaseReceipts.organizationId} = ${organizationId} AND ${desktopPurchaseReceipts.status} = 'CONFIRMED'`)
    .groupBy(desktopPurchaseReceiptLines.purchaseOrderLineId);

  const balanceRows = await db
    .select({
      itemId: itemBalances.itemId,
      warehouseId: itemBalances.warehouseId,
      quantity: itemBalances.quantity,
    })
    .from(itemBalances)
    .innerJoin(warehouses, eq(warehouses.id, itemBalances.warehouseId))
    .where(eq(warehouses.organizationId, organizationId));

  const receivedByLine = new Map(receivedRows.map((row) => [row.purchaseOrderLineId, toNumber(row.quantity)]));
  const balanceByItemWarehouse = new Map(balanceRows.map((row) => [`${row.itemId}:${row.warehouseId}`, toNumber(row.quantity)]));
  const linesByOrder = new Map<string, DesktopPurchaseReceiptDraftOrder["lines"]>();

  for (const line of lineRows) {
    const orderedQuantity = toNumber(line.orderedQuantity);
    const previouslyReceivedQuantity = receivedByLine.get(line.id) ?? 0;
    const remainingQuantity = Math.max(0, orderedQuantity - previouslyReceivedQuantity);
    if (remainingQuantity <= 0) continue;
    const list = linesByOrder.get(line.purchaseOrderId) ?? [];
    list.push({
      id: line.id,
      itemId: line.itemId,
      itemCode: line.itemCode,
      itemName: line.itemName ?? line.itemCode,
      externalCodes: line.externalCodes,
      orderedQuantity,
      previouslyReceivedQuantity,
      remainingQuantity,
      availableQuantity: balanceByItemWarehouse.get(`${line.itemId}:${line.warehouseId}`) ?? 0,
      unitCost: toNumber(line.unitCost),
    });
    linesByOrder.set(line.purchaseOrderId, list);
  }

  return orderRows
    .map((order): DesktopPurchaseReceiptDraftOrder => ({
      ...order,
      lines: linesByOrder.get(order.id) ?? [],
    }))
    .filter((order) => order.lines.length > 0);
}

export async function listDesktopPurchaseReceipts(organizationId: string) {
  return getDesktopDrizzle().db
    .select({
      number: desktopPurchaseReceipts.number,
      orderNumber: desktopPurchaseOrders.number,
      receiptDate: desktopPurchaseReceipts.receiptDate,
      status: desktopPurchaseReceipts.status,
      supplierName: businessPartners.nameAr,
      totalQuantity: desktopPurchaseReceipts.totalQuantity,
      totalValue: desktopPurchaseReceipts.totalValue,
    })
    .from(desktopPurchaseReceipts)
    .innerJoin(desktopPurchaseOrders, eq(desktopPurchaseOrders.id, desktopPurchaseReceipts.purchaseOrderId))
    .innerJoin(businessPartners, eq(businessPartners.id, desktopPurchaseReceipts.supplierId))
    .where(eq(desktopPurchaseReceipts.organizationId, organizationId))
    .orderBy(sql`${desktopPurchaseReceipts.createdAt} DESC`);
}

export async function getDesktopPurchaseInvoiceDraftData(organizationId: string) {
  const { db } = getDesktopDrizzle();
  const invoicedRows = await db
    .select({
      receiptId: desktopPurchaseInvoices.purchaseReceiptId,
    })
    .from(desktopPurchaseInvoices)
    .where(sql`${desktopPurchaseInvoices.organizationId} = ${organizationId} AND ${desktopPurchaseInvoices.status} != 'CANCELLED'`);
  const invoicedReceiptIds = new Set(invoicedRows.map((row) => row.receiptId));

  const receiptRows = await db
    .select({
      id: desktopPurchaseReceipts.id,
      number: desktopPurchaseReceipts.number,
      orderNumber: desktopPurchaseOrders.number,
      supplierName: businessPartners.nameAr,
      receiptDate: desktopPurchaseReceipts.receiptDate,
    })
    .from(desktopPurchaseReceipts)
    .innerJoin(desktopPurchaseOrders, eq(desktopPurchaseOrders.id, desktopPurchaseReceipts.purchaseOrderId))
    .innerJoin(businessPartners, eq(businessPartners.id, desktopPurchaseReceipts.supplierId))
    .where(sql`${desktopPurchaseReceipts.organizationId} = ${organizationId} AND ${desktopPurchaseReceipts.status} = 'CONFIRMED'`)
    .orderBy(sql`${desktopPurchaseReceipts.createdAt} DESC`);

  const lineRows = await db
    .select({
      id: desktopPurchaseReceiptLines.id,
      receiptId: desktopPurchaseReceiptLines.purchaseReceiptId,
      itemId: desktopPurchaseReceiptLines.itemId,
      itemCode: desktopPurchaseReceiptLines.itemCode,
      itemName: items.nameAr,
      externalCodes: desktopPurchaseReceiptLines.externalCodes,
      quantity: desktopPurchaseReceiptLines.receivedQuantity,
      unitPrice: desktopPurchaseReceiptLines.unitCost,
      lineTotal: desktopPurchaseReceiptLines.lineValue,
    })
    .from(desktopPurchaseReceiptLines)
    .innerJoin(items, eq(items.id, desktopPurchaseReceiptLines.itemId))
    .innerJoin(desktopPurchaseReceipts, eq(desktopPurchaseReceipts.id, desktopPurchaseReceiptLines.purchaseReceiptId))
    .where(sql`${desktopPurchaseReceipts.organizationId} = ${organizationId} AND ${desktopPurchaseReceipts.status} = 'CONFIRMED'`);

  const linesByReceipt = new Map<string, DesktopPurchaseInvoiceDraftReceipt["lines"]>();
  for (const line of lineRows) {
    const list = linesByReceipt.get(line.receiptId) ?? [];
    list.push({
      id: line.id,
      itemId: line.itemId,
      itemCode: line.itemCode,
      itemName: line.itemName ?? line.itemCode,
      externalCodes: line.externalCodes,
      quantity: toNumber(line.quantity),
      unitPrice: toNumber(line.unitPrice),
      discountAmount: 0,
      taxAmount: 0,
      lineTotal: toNumber(line.lineTotal),
    });
    linesByReceipt.set(line.receiptId, list);
  }

  return receiptRows
    .filter((receipt) => !invoicedReceiptIds.has(receipt.id))
    .map((receipt): DesktopPurchaseInvoiceDraftReceipt => ({
      ...receipt,
      lines: linesByReceipt.get(receipt.id) ?? [],
    }))
    .filter((receipt) => receipt.lines.length > 0);
}

export async function listDesktopPurchaseInvoices(organizationId: string) {
  return getDesktopDrizzle().db
    .select({
      number: desktopPurchaseInvoices.number,
      receiptNumber: desktopPurchaseReceipts.number,
      orderNumber: desktopPurchaseOrders.number,
      invoiceDate: desktopPurchaseInvoices.invoiceDate,
      status: desktopPurchaseInvoices.status,
      paymentStatus: desktopPurchaseInvoices.paymentStatus,
      supplierName: businessPartners.nameAr,
      grandTotal: desktopPurchaseInvoices.grandTotal,
    })
    .from(desktopPurchaseInvoices)
    .innerJoin(desktopPurchaseReceipts, eq(desktopPurchaseReceipts.id, desktopPurchaseInvoices.purchaseReceiptId))
    .innerJoin(desktopPurchaseOrders, eq(desktopPurchaseOrders.id, desktopPurchaseInvoices.purchaseOrderId))
    .innerJoin(businessPartners, eq(businessPartners.id, desktopPurchaseInvoices.supplierId))
    .where(eq(desktopPurchaseInvoices.organizationId, organizationId))
    .orderBy(sql`${desktopPurchaseInvoices.createdAt} DESC`);
}

export async function getDesktopPurchaseReturnDraftData(organizationId: string) {
  const { db } = getDesktopDrizzle();
  const invoiceRows = await db
    .select({
      id: desktopPurchaseInvoices.id,
      number: desktopPurchaseInvoices.number,
      receiptNumber: desktopPurchaseReceipts.number,
      supplierName: businessPartners.nameAr,
      invoiceDate: desktopPurchaseInvoices.invoiceDate,
    })
    .from(desktopPurchaseInvoices)
    .innerJoin(desktopPurchaseReceipts, eq(desktopPurchaseReceipts.id, desktopPurchaseInvoices.purchaseReceiptId))
    .innerJoin(businessPartners, eq(businessPartners.id, desktopPurchaseInvoices.supplierId))
    .where(sql`${desktopPurchaseInvoices.organizationId} = ${organizationId} AND ${desktopPurchaseInvoices.status} = 'CONFIRMED'`)
    .orderBy(sql`${desktopPurchaseInvoices.createdAt} DESC`);

  const returnedRows = await db
    .select({
      purchaseInvoiceLineId: desktopPurchaseReturnLines.purchaseInvoiceLineId,
      quantity: sql<number>`COALESCE(SUM(${desktopPurchaseReturnLines.returnQuantity}), 0)`,
    })
    .from(desktopPurchaseReturnLines)
    .innerJoin(desktopPurchaseReturns, eq(desktopPurchaseReturns.id, desktopPurchaseReturnLines.purchaseReturnId))
    .where(sql`${desktopPurchaseReturns.organizationId} = ${organizationId} AND ${desktopPurchaseReturns.status} != 'CANCELLED'`)
    .groupBy(desktopPurchaseReturnLines.purchaseInvoiceLineId);
  const returnedByLine = new Map(returnedRows.map((row) => [row.purchaseInvoiceLineId, toNumber(row.quantity)]));

  const lineRows = await db
    .select({
      id: desktopPurchaseInvoiceLines.id,
      invoiceId: desktopPurchaseInvoiceLines.purchaseInvoiceId,
      itemId: desktopPurchaseInvoiceLines.itemId,
      warehouseId: desktopPurchaseReceiptLines.warehouseId,
      warehouseName: warehouses.nameAr,
      itemCode: desktopPurchaseInvoiceLines.itemCode,
      itemName: items.nameAr,
      externalCodes: desktopPurchaseInvoiceLines.externalCodes,
      invoicedQuantity: desktopPurchaseInvoiceLines.quantity,
      unitPrice: desktopPurchaseInvoiceLines.unitPrice,
      unitCost: desktopPurchaseReceiptLines.unitCost,
      availableQuantity: itemBalances.quantity,
    })
    .from(desktopPurchaseInvoiceLines)
    .innerJoin(desktopPurchaseInvoices, eq(desktopPurchaseInvoices.id, desktopPurchaseInvoiceLines.purchaseInvoiceId))
    .innerJoin(desktopPurchaseReceiptLines, eq(desktopPurchaseReceiptLines.id, desktopPurchaseInvoiceLines.purchaseReceiptLineId))
    .innerJoin(warehouses, eq(warehouses.id, desktopPurchaseReceiptLines.warehouseId))
    .innerJoin(items, eq(items.id, desktopPurchaseInvoiceLines.itemId))
    .leftJoin(itemBalances, sql`${itemBalances.itemId} = ${desktopPurchaseInvoiceLines.itemId} AND ${itemBalances.warehouseId} = ${desktopPurchaseReceiptLines.warehouseId}`)
    .where(sql`${desktopPurchaseInvoices.organizationId} = ${organizationId} AND ${desktopPurchaseInvoices.status} = 'CONFIRMED'`);

  const linesByInvoice = new Map<string, DesktopPurchaseReturnDraftInvoice["lines"]>();
  for (const line of lineRows) {
    const invoicedQuantity = toNumber(line.invoicedQuantity);
    const previouslyReturnedQuantity = returnedByLine.get(line.id) ?? 0;
    const remainingQuantity = Math.max(0, invoicedQuantity - previouslyReturnedQuantity);
    if (remainingQuantity <= 0) continue;
    const list = linesByInvoice.get(line.invoiceId) ?? [];
    list.push({
      id: line.id,
      itemId: line.itemId,
      warehouseId: line.warehouseId,
      warehouseName: line.warehouseName ?? "-",
      itemCode: line.itemCode,
      itemName: line.itemName ?? line.itemCode,
      externalCodes: line.externalCodes,
      invoicedQuantity,
      previouslyReturnedQuantity,
      remainingQuantity,
      availableQuantity: toNumber(line.availableQuantity),
      unitPrice: toNumber(line.unitPrice),
      unitCost: toNumber(line.unitCost),
    });
    linesByInvoice.set(line.invoiceId, list);
  }

  return invoiceRows
    .map((invoice): DesktopPurchaseReturnDraftInvoice => ({ ...invoice, lines: linesByInvoice.get(invoice.id) ?? [] }))
    .filter((invoice) => invoice.lines.length > 0);
}

export async function listDesktopPurchaseReturns(organizationId: string) {
  return getDesktopDrizzle().db
    .select({
      number: desktopPurchaseReturns.number,
      invoiceNumber: desktopPurchaseInvoices.number,
      receiptNumber: desktopPurchaseReceipts.number,
      returnDate: desktopPurchaseReturns.returnDate,
      status: desktopPurchaseReturns.status,
      supplierName: businessPartners.nameAr,
      grandTotal: desktopPurchaseReturns.grandTotal,
      stockValue: desktopPurchaseReturns.stockValue,
    })
    .from(desktopPurchaseReturns)
    .innerJoin(desktopPurchaseInvoices, eq(desktopPurchaseInvoices.id, desktopPurchaseReturns.purchaseInvoiceId))
    .innerJoin(desktopPurchaseReceipts, eq(desktopPurchaseReceipts.id, desktopPurchaseReturns.purchaseReceiptId))
    .innerJoin(businessPartners, eq(businessPartners.id, desktopPurchaseReturns.supplierId))
    .where(eq(desktopPurchaseReturns.organizationId, organizationId))
    .orderBy(sql`${desktopPurchaseReturns.createdAt} DESC`);
}

export async function getDesktopSupplierPaymentDraftData(organizationId: string) {
  const { db } = getDesktopDrizzle();
  const invoiceRows = await db
    .select({
      id: desktopPurchaseInvoices.id,
      number: desktopPurchaseInvoices.number,
      supplierName: businessPartners.nameAr,
      invoiceDate: desktopPurchaseInvoices.invoiceDate,
      grandTotal: desktopPurchaseInvoices.grandTotal,
    })
    .from(desktopPurchaseInvoices)
    .innerJoin(businessPartners, eq(businessPartners.id, desktopPurchaseInvoices.supplierId))
    .where(sql`${desktopPurchaseInvoices.organizationId} = ${organizationId} AND ${desktopPurchaseInvoices.status} = 'CONFIRMED' AND ${desktopPurchaseInvoices.paymentStatus} != 'PAID'`)
    .orderBy(sql`${desktopPurchaseInvoices.createdAt} DESC`);

  const paidRows = await db
    .select({
      purchaseInvoiceId: desktopSupplierPayments.purchaseInvoiceId,
      amount: sql<number>`COALESCE(SUM(${desktopSupplierPayments.amount}), 0)`,
    })
    .from(desktopSupplierPayments)
    .where(sql`${desktopSupplierPayments.organizationId} = ${organizationId} AND ${desktopSupplierPayments.status} = 'CONFIRMED'`)
    .groupBy(desktopSupplierPayments.purchaseInvoiceId);

  const paidByInvoice = new Map(paidRows.map((row) => [row.purchaseInvoiceId, toNumber(row.amount)]));
  return invoiceRows
    .map((invoice): DesktopSupplierPaymentDraftInvoice => {
      const grandTotal = toNumber(invoice.grandTotal);
      const paidAmount = paidByInvoice.get(invoice.id) ?? 0;
      return {
        id: invoice.id,
        number: invoice.number,
        supplierName: invoice.supplierName,
        invoiceDate: invoice.invoiceDate,
        grandTotal,
        paidAmount,
        remainingAmount: Math.max(0, grandTotal - paidAmount),
      };
    })
    .filter((invoice) => invoice.remainingAmount > 0);
}

export async function listDesktopSupplierPayments(organizationId: string) {
  return getDesktopDrizzle().db
    .select({
      number: desktopSupplierPayments.number,
      invoiceNumber: desktopPurchaseInvoices.number,
      paymentDate: desktopSupplierPayments.paymentDate,
      status: desktopSupplierPayments.status,
      supplierName: businessPartners.nameAr,
      method: desktopSupplierPayments.method,
      amount: desktopSupplierPayments.amount,
    })
    .from(desktopSupplierPayments)
    .innerJoin(desktopPurchaseInvoices, eq(desktopPurchaseInvoices.id, desktopSupplierPayments.purchaseInvoiceId))
    .innerJoin(businessPartners, eq(businessPartners.id, desktopSupplierPayments.supplierId))
    .where(eq(desktopSupplierPayments.organizationId, organizationId))
    .orderBy(sql`${desktopSupplierPayments.createdAt} DESC`);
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

export async function getDesktopSalesDeliveryDraftData(organizationId: string) {
  const { db } = getDesktopDrizzle();
  const orderRows = await db
    .select({
      id: desktopSalesOrders.id,
      number: desktopSalesOrders.number,
      customerName: businessPartners.nameAr,
    })
    .from(desktopSalesOrders)
    .innerJoin(businessPartners, eq(businessPartners.id, desktopSalesOrders.customerId))
    .where(sql`${desktopSalesOrders.organizationId} = ${organizationId} AND ${desktopSalesOrders.status} = 'CONFIRMED'`)
    .orderBy(sql`${desktopSalesOrders.createdAt} DESC`);

  const lineRows = await db
    .select({
      id: desktopSalesOrderLines.id,
      salesOrderId: desktopSalesOrderLines.salesOrderId,
      itemId: desktopSalesOrderLines.itemId,
      warehouseId: desktopSalesOrderLines.warehouseId,
      warehouseName: warehouses.nameAr,
      itemCode: desktopSalesOrderLines.itemCode,
      itemName: items.nameAr,
      externalCodes: desktopSalesOrderLines.externalCodes,
      orderedQuantity: desktopSalesOrderLines.quantity,
    })
    .from(desktopSalesOrderLines)
    .innerJoin(desktopSalesOrders, eq(desktopSalesOrders.id, desktopSalesOrderLines.salesOrderId))
    .innerJoin(items, eq(items.id, desktopSalesOrderLines.itemId))
    .innerJoin(warehouses, eq(warehouses.id, desktopSalesOrderLines.warehouseId))
    .where(sql`${desktopSalesOrders.organizationId} = ${organizationId} AND ${desktopSalesOrders.status} = 'CONFIRMED'`);

  const deliveredRows = await db
    .select({
      salesOrderLineId: desktopSalesDeliveryLines.salesOrderLineId,
      quantity: sql<number>`COALESCE(SUM(${desktopSalesDeliveryLines.deliveredQuantity}), 0)`,
    })
    .from(desktopSalesDeliveryLines)
    .innerJoin(desktopSalesDeliveries, eq(desktopSalesDeliveries.id, desktopSalesDeliveryLines.salesDeliveryId))
    .where(sql`${desktopSalesDeliveries.organizationId} = ${organizationId} AND ${desktopSalesDeliveries.status} = 'CONFIRMED'`)
    .groupBy(desktopSalesDeliveryLines.salesOrderLineId);

  const balanceRows = await db
    .select({
      itemId: itemBalances.itemId,
      warehouseId: itemBalances.warehouseId,
      quantity: itemBalances.quantity,
      avgCost: itemBalances.avgCost,
    })
    .from(itemBalances)
    .innerJoin(warehouses, eq(warehouses.id, itemBalances.warehouseId))
    .where(eq(warehouses.organizationId, organizationId));

  const deliveredByLine = new Map(deliveredRows.map((row) => [row.salesOrderLineId, toNumber(row.quantity)]));
  const balanceByItemWarehouse = new Map(balanceRows.map((row) => [`${row.itemId}:${row.warehouseId}`, { quantity: toNumber(row.quantity), avgCost: toNumber(row.avgCost) }]));
  const linesByOrder = new Map<string, DesktopSalesDeliveryDraftOrder["lines"]>();
  for (const line of lineRows) {
    const orderedQuantity = toNumber(line.orderedQuantity);
    const previouslyDeliveredQuantity = deliveredByLine.get(line.id) ?? 0;
    const remainingQuantity = Math.max(0, orderedQuantity - previouslyDeliveredQuantity);
    if (remainingQuantity <= 0) continue;
    const stock = balanceByItemWarehouse.get(`${line.itemId}:${line.warehouseId}`);
    const list = linesByOrder.get(line.salesOrderId) ?? [];
    list.push({
      id: line.id,
      itemId: line.itemId,
      warehouseId: line.warehouseId,
      warehouseName: line.warehouseName,
      itemCode: line.itemCode,
      itemName: line.itemName ?? line.itemCode,
      externalCodes: line.externalCodes,
      orderedQuantity,
      previouslyDeliveredQuantity,
      remainingQuantity,
      availableQuantity: stock?.quantity ?? 0,
      unitCost: stock?.avgCost ?? 0,
    });
    linesByOrder.set(line.salesOrderId, list);
  }

  return orderRows
    .map((order): DesktopSalesDeliveryDraftOrder => ({ ...order, lines: linesByOrder.get(order.id) ?? [] }))
    .filter((order) => order.lines.length > 0);
}

export async function listDesktopSalesDeliveries(organizationId: string) {
  return getDesktopDrizzle().db
    .select({
      number: desktopSalesDeliveries.number,
      orderNumber: desktopSalesOrders.number,
      deliveryDate: desktopSalesDeliveries.deliveryDate,
      status: desktopSalesDeliveries.status,
      customerName: businessPartners.nameAr,
      totalQuantity: desktopSalesDeliveries.totalQuantity,
      totalValue: desktopSalesDeliveries.totalValue,
    })
    .from(desktopSalesDeliveries)
    .innerJoin(desktopSalesOrders, eq(desktopSalesOrders.id, desktopSalesDeliveries.salesOrderId))
    .innerJoin(businessPartners, eq(businessPartners.id, desktopSalesDeliveries.customerId))
    .where(eq(desktopSalesDeliveries.organizationId, organizationId))
    .orderBy(sql`${desktopSalesDeliveries.createdAt} DESC`);
}

export async function getDesktopSalesInvoiceDraftData(organizationId: string) {
  const { db } = getDesktopDrizzle();
  const invoicedRows = await db
    .select({ deliveryId: desktopSalesInvoices.salesDeliveryId })
    .from(desktopSalesInvoices)
    .where(sql`${desktopSalesInvoices.organizationId} = ${organizationId} AND ${desktopSalesInvoices.status} != 'CANCELLED'`);
  const invoicedDeliveryIds = new Set(invoicedRows.map((row) => row.deliveryId));

  const deliveryRows = await db
    .select({
      id: desktopSalesDeliveries.id,
      number: desktopSalesDeliveries.number,
      orderNumber: desktopSalesOrders.number,
      customerName: businessPartners.nameAr,
      deliveryDate: desktopSalesDeliveries.deliveryDate,
    })
    .from(desktopSalesDeliveries)
    .innerJoin(desktopSalesOrders, eq(desktopSalesOrders.id, desktopSalesDeliveries.salesOrderId))
    .innerJoin(businessPartners, eq(businessPartners.id, desktopSalesDeliveries.customerId))
    .where(sql`${desktopSalesDeliveries.organizationId} = ${organizationId} AND ${desktopSalesDeliveries.status} = 'CONFIRMED'`)
    .orderBy(sql`${desktopSalesDeliveries.createdAt} DESC`);

  const lineRows = await db
    .select({
      id: desktopSalesDeliveryLines.id,
      deliveryId: desktopSalesDeliveryLines.salesDeliveryId,
      itemId: desktopSalesDeliveryLines.itemId,
      itemCode: desktopSalesDeliveryLines.itemCode,
      itemName: items.nameAr,
      externalCodes: desktopSalesDeliveryLines.externalCodes,
      quantity: desktopSalesDeliveryLines.deliveredQuantity,
      unitPrice: desktopSalesOrderLines.unitPrice,
    })
    .from(desktopSalesDeliveryLines)
    .innerJoin(items, eq(items.id, desktopSalesDeliveryLines.itemId))
    .innerJoin(desktopSalesOrderLines, eq(desktopSalesOrderLines.id, desktopSalesDeliveryLines.salesOrderLineId))
    .innerJoin(desktopSalesDeliveries, eq(desktopSalesDeliveries.id, desktopSalesDeliveryLines.salesDeliveryId))
    .where(sql`${desktopSalesDeliveries.organizationId} = ${organizationId} AND ${desktopSalesDeliveries.status} = 'CONFIRMED'`);

  const linesByDelivery = new Map<string, DesktopSalesInvoiceDraftDelivery["lines"]>();
  for (const line of lineRows) {
    const quantity = toNumber(line.quantity);
    const unitPrice = toNumber(line.unitPrice);
    const list = linesByDelivery.get(line.deliveryId) ?? [];
    list.push({
      id: line.id,
      itemId: line.itemId,
      itemCode: line.itemCode,
      itemName: line.itemName ?? line.itemCode,
      externalCodes: line.externalCodes,
      quantity,
      unitPrice,
      discountAmount: 0,
      taxAmount: 0,
      lineTotal: quantity * unitPrice,
    });
    linesByDelivery.set(line.deliveryId, list);
  }

  return deliveryRows
    .filter((delivery) => !invoicedDeliveryIds.has(delivery.id))
    .map((delivery): DesktopSalesInvoiceDraftDelivery => ({
      ...delivery,
      lines: linesByDelivery.get(delivery.id) ?? [],
    }))
    .filter((delivery) => delivery.lines.length > 0);
}

export async function listDesktopSalesInvoices(organizationId: string) {
  return getDesktopDrizzle().db
    .select({
      number: desktopSalesInvoices.number,
      deliveryNumber: desktopSalesDeliveries.number,
      orderNumber: desktopSalesOrders.number,
      invoiceDate: desktopSalesInvoices.invoiceDate,
      status: desktopSalesInvoices.status,
      paymentStatus: desktopSalesInvoices.paymentStatus,
      customerName: businessPartners.nameAr,
      grandTotal: desktopSalesInvoices.grandTotal,
    })
    .from(desktopSalesInvoices)
    .innerJoin(desktopSalesDeliveries, eq(desktopSalesDeliveries.id, desktopSalesInvoices.salesDeliveryId))
    .innerJoin(desktopSalesOrders, eq(desktopSalesOrders.id, desktopSalesInvoices.salesOrderId))
    .innerJoin(businessPartners, eq(businessPartners.id, desktopSalesInvoices.customerId))
    .where(eq(desktopSalesInvoices.organizationId, organizationId))
    .orderBy(sql`${desktopSalesInvoices.createdAt} DESC`);
}

export async function getDesktopSalesReturnDraftData(organizationId: string) {
  const { db } = getDesktopDrizzle();
  const invoiceRows = await db
    .select({
      id: desktopSalesInvoices.id,
      number: desktopSalesInvoices.number,
      deliveryNumber: desktopSalesDeliveries.number,
      customerName: businessPartners.nameAr,
      invoiceDate: desktopSalesInvoices.invoiceDate,
    })
    .from(desktopSalesInvoices)
    .innerJoin(desktopSalesDeliveries, eq(desktopSalesDeliveries.id, desktopSalesInvoices.salesDeliveryId))
    .innerJoin(businessPartners, eq(businessPartners.id, desktopSalesInvoices.customerId))
    .where(sql`${desktopSalesInvoices.organizationId} = ${organizationId} AND ${desktopSalesInvoices.status} = 'CONFIRMED'`)
    .orderBy(sql`${desktopSalesInvoices.createdAt} DESC`);

  const returnedRows = await db
    .select({
      salesInvoiceLineId: desktopSalesReturnLines.salesInvoiceLineId,
      quantity: sql<number>`COALESCE(SUM(${desktopSalesReturnLines.returnQuantity}), 0)`,
    })
    .from(desktopSalesReturnLines)
    .innerJoin(desktopSalesReturns, eq(desktopSalesReturns.id, desktopSalesReturnLines.salesReturnId))
    .where(sql`${desktopSalesReturns.organizationId} = ${organizationId} AND ${desktopSalesReturns.status} != 'CANCELLED'`)
    .groupBy(desktopSalesReturnLines.salesInvoiceLineId);
  const returnedByLine = new Map(returnedRows.map((row) => [row.salesInvoiceLineId, toNumber(row.quantity)]));

  const lineRows = await db
    .select({
      id: desktopSalesInvoiceLines.id,
      invoiceId: desktopSalesInvoiceLines.salesInvoiceId,
      itemId: desktopSalesInvoiceLines.itemId,
      warehouseId: desktopSalesDeliveryLines.warehouseId,
      warehouseName: warehouses.nameAr,
      itemCode: desktopSalesInvoiceLines.itemCode,
      itemName: items.nameAr,
      externalCodes: desktopSalesInvoiceLines.externalCodes,
      invoicedQuantity: desktopSalesInvoiceLines.quantity,
      unitPrice: desktopSalesInvoiceLines.unitPrice,
      unitCost: desktopSalesDeliveryLines.unitCost,
    })
    .from(desktopSalesInvoiceLines)
    .innerJoin(desktopSalesInvoices, eq(desktopSalesInvoices.id, desktopSalesInvoiceLines.salesInvoiceId))
    .innerJoin(desktopSalesDeliveryLines, eq(desktopSalesDeliveryLines.id, desktopSalesInvoiceLines.salesDeliveryLineId))
    .innerJoin(warehouses, eq(warehouses.id, desktopSalesDeliveryLines.warehouseId))
    .innerJoin(items, eq(items.id, desktopSalesInvoiceLines.itemId))
    .where(sql`${desktopSalesInvoices.organizationId} = ${organizationId} AND ${desktopSalesInvoices.status} = 'CONFIRMED'`);

  const linesByInvoice = new Map<string, DesktopSalesReturnDraftInvoice["lines"]>();
  for (const line of lineRows) {
    const invoicedQuantity = toNumber(line.invoicedQuantity);
    const previouslyReturnedQuantity = returnedByLine.get(line.id) ?? 0;
    const remainingQuantity = Math.max(0, invoicedQuantity - previouslyReturnedQuantity);
    if (remainingQuantity <= 0) continue;
    const list = linesByInvoice.get(line.invoiceId) ?? [];
    list.push({
      id: line.id,
      itemId: line.itemId,
      warehouseId: line.warehouseId,
      warehouseName: line.warehouseName ?? "-",
      itemCode: line.itemCode,
      itemName: line.itemName ?? line.itemCode,
      externalCodes: line.externalCodes,
      invoicedQuantity,
      previouslyReturnedQuantity,
      remainingQuantity,
      unitPrice: toNumber(line.unitPrice),
      unitCost: toNumber(line.unitCost),
    });
    linesByInvoice.set(line.invoiceId, list);
  }

  return invoiceRows
    .map((invoice): DesktopSalesReturnDraftInvoice => ({ ...invoice, lines: linesByInvoice.get(invoice.id) ?? [] }))
    .filter((invoice) => invoice.lines.length > 0);
}

export async function listDesktopSalesReturns(organizationId: string) {
  return getDesktopDrizzle().db
    .select({
      number: desktopSalesReturns.number,
      invoiceNumber: desktopSalesInvoices.number,
      deliveryNumber: desktopSalesDeliveries.number,
      returnDate: desktopSalesReturns.returnDate,
      status: desktopSalesReturns.status,
      customerName: businessPartners.nameAr,
      grandTotal: desktopSalesReturns.grandTotal,
      stockValue: desktopSalesReturns.stockValue,
    })
    .from(desktopSalesReturns)
    .innerJoin(desktopSalesInvoices, eq(desktopSalesInvoices.id, desktopSalesReturns.salesInvoiceId))
    .innerJoin(desktopSalesDeliveries, eq(desktopSalesDeliveries.id, desktopSalesReturns.salesDeliveryId))
    .innerJoin(businessPartners, eq(businessPartners.id, desktopSalesReturns.customerId))
    .where(eq(desktopSalesReturns.organizationId, organizationId))
    .orderBy(sql`${desktopSalesReturns.createdAt} DESC`);
}

export async function getDesktopCustomerReceiptDraftData(organizationId: string) {
  const { db } = getDesktopDrizzle();
  const invoiceRows = await db
    .select({
      id: desktopSalesInvoices.id,
      number: desktopSalesInvoices.number,
      customerName: businessPartners.nameAr,
      invoiceDate: desktopSalesInvoices.invoiceDate,
      grandTotal: desktopSalesInvoices.grandTotal,
    })
    .from(desktopSalesInvoices)
    .innerJoin(businessPartners, eq(businessPartners.id, desktopSalesInvoices.customerId))
    .where(sql`${desktopSalesInvoices.organizationId} = ${organizationId} AND ${desktopSalesInvoices.status} = 'CONFIRMED' AND ${desktopSalesInvoices.paymentStatus} != 'PAID'`)
    .orderBy(sql`${desktopSalesInvoices.createdAt} DESC`);

  const receivedRows = await db
    .select({
      salesInvoiceId: desktopCustomerReceipts.salesInvoiceId,
      amount: sql<number>`COALESCE(SUM(${desktopCustomerReceipts.amount}), 0)`,
    })
    .from(desktopCustomerReceipts)
    .where(sql`${desktopCustomerReceipts.organizationId} = ${organizationId} AND ${desktopCustomerReceipts.status} = 'CONFIRMED'`)
    .groupBy(desktopCustomerReceipts.salesInvoiceId);

  const receivedByInvoice = new Map(receivedRows.map((row) => [row.salesInvoiceId, toNumber(row.amount)]));
  return invoiceRows
    .map((invoice): DesktopCustomerReceiptDraftInvoice => {
      const grandTotal = toNumber(invoice.grandTotal);
      const receivedAmount = receivedByInvoice.get(invoice.id) ?? 0;
      return {
        id: invoice.id,
        number: invoice.number,
        customerName: invoice.customerName,
        invoiceDate: invoice.invoiceDate,
        grandTotal,
        receivedAmount,
        remainingAmount: Math.max(0, grandTotal - receivedAmount),
      };
    })
    .filter((invoice) => invoice.remainingAmount > 0);
}

export async function listDesktopCustomerReceipts(organizationId: string) {
  return getDesktopDrizzle().db
    .select({
      number: desktopCustomerReceipts.number,
      invoiceNumber: desktopSalesInvoices.number,
      receiptDate: desktopCustomerReceipts.receiptDate,
      status: desktopCustomerReceipts.status,
      customerName: businessPartners.nameAr,
      method: desktopCustomerReceipts.method,
      amount: desktopCustomerReceipts.amount,
    })
    .from(desktopCustomerReceipts)
    .innerJoin(desktopSalesInvoices, eq(desktopSalesInvoices.id, desktopCustomerReceipts.salesInvoiceId))
    .innerJoin(businessPartners, eq(businessPartners.id, desktopCustomerReceipts.customerId))
    .where(eq(desktopCustomerReceipts.organizationId, organizationId))
    .orderBy(sql`${desktopCustomerReceipts.createdAt} DESC`);
}

export async function getDesktopSalesDelivery(organizationId: string, number: string) {
  const { db } = getDesktopDrizzle();
  const [delivery] = await db
    .select({
      id: desktopSalesDeliveries.id,
      number: desktopSalesDeliveries.number,
      orderNumber: desktopSalesOrders.number,
      deliveryDate: desktopSalesDeliveries.deliveryDate,
      status: desktopSalesDeliveries.status,
      customerName: businessPartners.nameAr,
      totalQuantity: desktopSalesDeliveries.totalQuantity,
      totalValue: desktopSalesDeliveries.totalValue,
      notes: desktopSalesDeliveries.notes,
    })
    .from(desktopSalesDeliveries)
    .innerJoin(desktopSalesOrders, eq(desktopSalesOrders.id, desktopSalesDeliveries.salesOrderId))
    .innerJoin(businessPartners, eq(businessPartners.id, desktopSalesDeliveries.customerId))
    .where(sql`${desktopSalesDeliveries.organizationId} = ${organizationId} AND ${desktopSalesDeliveries.number} = ${number}`)
    .limit(1);
  if (!delivery) return null;
  const lines = await db
    .select({
      itemCode: desktopSalesDeliveryLines.itemCode,
      itemName: items.nameAr,
      warehouseName: warehouses.nameAr,
      externalCodes: desktopSalesDeliveryLines.externalCodes,
      orderedQuantity: desktopSalesDeliveryLines.orderedQuantity,
      previouslyDeliveredQuantity: desktopSalesDeliveryLines.previouslyDeliveredQuantity,
      deliveredQuantity: desktopSalesDeliveryLines.deliveredQuantity,
      availableQuantity: desktopSalesDeliveryLines.availableQuantity,
      unitCost: desktopSalesDeliveryLines.unitCost,
      valueChange: desktopSalesDeliveryLines.valueChange,
    })
    .from(desktopSalesDeliveryLines)
    .innerJoin(items, eq(items.id, desktopSalesDeliveryLines.itemId))
    .innerJoin(warehouses, eq(warehouses.id, desktopSalesDeliveryLines.warehouseId))
    .where(eq(desktopSalesDeliveryLines.salesDeliveryId, delivery.id));
  return {
    ...delivery,
    totalQuantity: toNumber(delivery.totalQuantity),
    totalValue: toNumber(delivery.totalValue),
    lines: lines.map((line) => ({
      ...line,
      itemName: line.itemName ?? line.itemCode,
      orderedQuantity: toNumber(line.orderedQuantity),
      previouslyDeliveredQuantity: toNumber(line.previouslyDeliveredQuantity),
      deliveredQuantity: toNumber(line.deliveredQuantity),
      availableQuantity: toNumber(line.availableQuantity),
      unitCost: toNumber(line.unitCost),
      valueChange: toNumber(line.valueChange),
    })),
  };
}

export async function getDesktopSalesInvoice(organizationId: string, number: string) {
  const { db } = getDesktopDrizzle();
  const [invoice] = await db
    .select({
      id: desktopSalesInvoices.id,
      number: desktopSalesInvoices.number,
      deliveryNumber: desktopSalesDeliveries.number,
      orderNumber: desktopSalesOrders.number,
      invoiceDate: desktopSalesInvoices.invoiceDate,
      status: desktopSalesInvoices.status,
      paymentStatus: desktopSalesInvoices.paymentStatus,
      customerName: businessPartners.nameAr,
      customerInvoiceReference: desktopSalesInvoices.customerInvoiceReference,
      subtotal: desktopSalesInvoices.subtotal,
      discountTotal: desktopSalesInvoices.discountTotal,
      taxTotal: desktopSalesInvoices.taxTotal,
      grandTotal: desktopSalesInvoices.grandTotal,
      notes: desktopSalesInvoices.notes,
    })
    .from(desktopSalesInvoices)
    .innerJoin(desktopSalesDeliveries, eq(desktopSalesDeliveries.id, desktopSalesInvoices.salesDeliveryId))
    .innerJoin(desktopSalesOrders, eq(desktopSalesOrders.id, desktopSalesInvoices.salesOrderId))
    .innerJoin(businessPartners, eq(businessPartners.id, desktopSalesInvoices.customerId))
    .where(sql`${desktopSalesInvoices.organizationId} = ${organizationId} AND ${desktopSalesInvoices.number} = ${number}`)
    .limit(1);
  if (!invoice) return null;
  const lines = await db
    .select({
      itemCode: desktopSalesInvoiceLines.itemCode,
      itemName: items.nameAr,
      externalCodes: desktopSalesInvoiceLines.externalCodes,
      quantity: desktopSalesInvoiceLines.quantity,
      unitPrice: desktopSalesInvoiceLines.unitPrice,
      discountAmount: desktopSalesInvoiceLines.discountAmount,
      taxAmount: desktopSalesInvoiceLines.taxAmount,
      lineTotal: desktopSalesInvoiceLines.lineTotal,
    })
    .from(desktopSalesInvoiceLines)
    .innerJoin(items, eq(items.id, desktopSalesInvoiceLines.itemId))
    .where(eq(desktopSalesInvoiceLines.salesInvoiceId, invoice.id));
  return {
    ...invoice,
    subtotal: toNumber(invoice.subtotal),
    discountTotal: toNumber(invoice.discountTotal),
    taxTotal: toNumber(invoice.taxTotal),
    grandTotal: toNumber(invoice.grandTotal),
    lines: lines.map((line) => ({
      ...line,
      itemName: line.itemName ?? line.itemCode,
      quantity: toNumber(line.quantity),
      unitPrice: toNumber(line.unitPrice),
      discountAmount: toNumber(line.discountAmount),
      taxAmount: toNumber(line.taxAmount),
      lineTotal: toNumber(line.lineTotal),
    })),
  };
}

export async function getDesktopSalesReturn(organizationId: string, number: string) {
  const { db } = getDesktopDrizzle();
  const [salesReturn] = await db
    .select({
      id: desktopSalesReturns.id,
      number: desktopSalesReturns.number,
      invoiceNumber: desktopSalesInvoices.number,
      deliveryNumber: desktopSalesDeliveries.number,
      returnDate: desktopSalesReturns.returnDate,
      status: desktopSalesReturns.status,
      customerName: businessPartners.nameAr,
      reason: desktopSalesReturns.reason,
      subtotal: desktopSalesReturns.subtotal,
      discountTotal: desktopSalesReturns.discountTotal,
      taxTotal: desktopSalesReturns.taxTotal,
      grandTotal: desktopSalesReturns.grandTotal,
      stockValue: desktopSalesReturns.stockValue,
      notes: desktopSalesReturns.notes,
    })
    .from(desktopSalesReturns)
    .innerJoin(desktopSalesInvoices, eq(desktopSalesInvoices.id, desktopSalesReturns.salesInvoiceId))
    .innerJoin(desktopSalesDeliveries, eq(desktopSalesDeliveries.id, desktopSalesReturns.salesDeliveryId))
    .innerJoin(businessPartners, eq(businessPartners.id, desktopSalesReturns.customerId))
    .where(sql`${desktopSalesReturns.organizationId} = ${organizationId} AND ${desktopSalesReturns.number} = ${number}`)
    .limit(1);
  if (!salesReturn) return null;
  const lines = await db
    .select({
      itemCode: desktopSalesReturnLines.itemCode,
      itemName: items.nameAr,
      warehouseName: warehouses.nameAr,
      externalCodes: desktopSalesReturnLines.externalCodes,
      invoicedQuantity: desktopSalesReturnLines.invoicedQuantity,
      previouslyReturnedQuantity: desktopSalesReturnLines.previouslyReturnedQuantity,
      returnQuantity: desktopSalesReturnLines.returnQuantity,
      unitPrice: desktopSalesReturnLines.unitPrice,
      discountAmount: desktopSalesReturnLines.discountAmount,
      taxAmount: desktopSalesReturnLines.taxAmount,
      lineTotal: desktopSalesReturnLines.lineTotal,
      unitCost: desktopSalesReturnLines.unitCost,
      stockValue: desktopSalesReturnLines.stockValue,
    })
    .from(desktopSalesReturnLines)
    .innerJoin(items, eq(items.id, desktopSalesReturnLines.itemId))
    .innerJoin(warehouses, eq(warehouses.id, desktopSalesReturnLines.warehouseId))
    .where(eq(desktopSalesReturnLines.salesReturnId, salesReturn.id));
  return {
    ...salesReturn,
    subtotal: toNumber(salesReturn.subtotal),
    discountTotal: toNumber(salesReturn.discountTotal),
    taxTotal: toNumber(salesReturn.taxTotal),
    grandTotal: toNumber(salesReturn.grandTotal),
    stockValue: toNumber(salesReturn.stockValue),
    lines: lines.map((line) => ({
      ...line,
      itemName: line.itemName ?? line.itemCode,
      warehouseName: line.warehouseName ?? "-",
      invoicedQuantity: toNumber(line.invoicedQuantity),
      previouslyReturnedQuantity: toNumber(line.previouslyReturnedQuantity),
      returnQuantity: toNumber(line.returnQuantity),
      unitPrice: toNumber(line.unitPrice),
      discountAmount: toNumber(line.discountAmount),
      taxAmount: toNumber(line.taxAmount),
      lineTotal: toNumber(line.lineTotal),
      unitCost: toNumber(line.unitCost),
      stockValue: toNumber(line.stockValue),
    })),
  };
}

export async function getDesktopCustomerReceipt(organizationId: string, number: string) {
  const { db } = getDesktopDrizzle();
  const [receipt] = await db
    .select({
      id: desktopCustomerReceipts.id,
      number: desktopCustomerReceipts.number,
      invoiceNumber: desktopSalesInvoices.number,
      receiptDate: desktopCustomerReceipts.receiptDate,
      status: desktopCustomerReceipts.status,
      customerName: businessPartners.nameAr,
      method: desktopCustomerReceipts.method,
      reference: desktopCustomerReceipts.reference,
      invoiceTotal: desktopCustomerReceipts.invoiceTotal,
      previouslyReceived: desktopCustomerReceipts.previouslyReceived,
      amount: desktopCustomerReceipts.amount,
      notes: desktopCustomerReceipts.notes,
    })
    .from(desktopCustomerReceipts)
    .innerJoin(desktopSalesInvoices, eq(desktopSalesInvoices.id, desktopCustomerReceipts.salesInvoiceId))
    .innerJoin(businessPartners, eq(businessPartners.id, desktopCustomerReceipts.customerId))
    .where(sql`${desktopCustomerReceipts.organizationId} = ${organizationId} AND ${desktopCustomerReceipts.number} = ${number}`)
    .limit(1);
  if (!receipt) return null;
  return {
    ...receipt,
    invoiceTotal: toNumber(receipt.invoiceTotal),
    previouslyReceived: toNumber(receipt.previouslyReceived),
    amount: toNumber(receipt.amount),
  };
}

export async function getDesktopSupplierPayment(organizationId: string, number: string) {
  const { db } = getDesktopDrizzle();
  const [payment] = await db
    .select({
      id: desktopSupplierPayments.id,
      number: desktopSupplierPayments.number,
      invoiceNumber: desktopPurchaseInvoices.number,
      paymentDate: desktopSupplierPayments.paymentDate,
      status: desktopSupplierPayments.status,
      supplierName: businessPartners.nameAr,
      method: desktopSupplierPayments.method,
      reference: desktopSupplierPayments.reference,
      invoiceTotal: desktopSupplierPayments.invoiceTotal,
      previouslyPaid: desktopSupplierPayments.previouslyPaid,
      amount: desktopSupplierPayments.amount,
      notes: desktopSupplierPayments.notes,
    })
    .from(desktopSupplierPayments)
    .innerJoin(desktopPurchaseInvoices, eq(desktopPurchaseInvoices.id, desktopSupplierPayments.purchaseInvoiceId))
    .innerJoin(businessPartners, eq(businessPartners.id, desktopSupplierPayments.supplierId))
    .where(sql`${desktopSupplierPayments.organizationId} = ${organizationId} AND ${desktopSupplierPayments.number} = ${number}`)
    .limit(1);
  if (!payment) return null;
  return {
    ...payment,
    invoiceTotal: toNumber(payment.invoiceTotal),
    previouslyPaid: toNumber(payment.previouslyPaid),
    amount: toNumber(payment.amount),
  };
}

export async function getDesktopPurchaseReturn(organizationId: string, number: string) {
  const { db } = getDesktopDrizzle();
  const [purchaseReturn] = await db
    .select({
      id: desktopPurchaseReturns.id,
      number: desktopPurchaseReturns.number,
      invoiceNumber: desktopPurchaseInvoices.number,
      receiptNumber: desktopPurchaseReceipts.number,
      returnDate: desktopPurchaseReturns.returnDate,
      status: desktopPurchaseReturns.status,
      supplierName: businessPartners.nameAr,
      reason: desktopPurchaseReturns.reason,
      subtotal: desktopPurchaseReturns.subtotal,
      discountTotal: desktopPurchaseReturns.discountTotal,
      taxTotal: desktopPurchaseReturns.taxTotal,
      grandTotal: desktopPurchaseReturns.grandTotal,
      stockValue: desktopPurchaseReturns.stockValue,
      notes: desktopPurchaseReturns.notes,
    })
    .from(desktopPurchaseReturns)
    .innerJoin(desktopPurchaseInvoices, eq(desktopPurchaseInvoices.id, desktopPurchaseReturns.purchaseInvoiceId))
    .innerJoin(desktopPurchaseReceipts, eq(desktopPurchaseReceipts.id, desktopPurchaseReturns.purchaseReceiptId))
    .innerJoin(businessPartners, eq(businessPartners.id, desktopPurchaseReturns.supplierId))
    .where(sql`${desktopPurchaseReturns.organizationId} = ${organizationId} AND ${desktopPurchaseReturns.number} = ${number}`)
    .limit(1);
  if (!purchaseReturn) return null;
  const lines = await db
    .select({
      itemCode: desktopPurchaseReturnLines.itemCode,
      itemName: items.nameAr,
      warehouseName: warehouses.nameAr,
      externalCodes: desktopPurchaseReturnLines.externalCodes,
      invoicedQuantity: desktopPurchaseReturnLines.invoicedQuantity,
      previouslyReturnedQuantity: desktopPurchaseReturnLines.previouslyReturnedQuantity,
      returnQuantity: desktopPurchaseReturnLines.returnQuantity,
      availableQuantity: desktopPurchaseReturnLines.availableQuantity,
      unitPrice: desktopPurchaseReturnLines.unitPrice,
      discountAmount: desktopPurchaseReturnLines.discountAmount,
      taxAmount: desktopPurchaseReturnLines.taxAmount,
      lineTotal: desktopPurchaseReturnLines.lineTotal,
      unitCost: desktopPurchaseReturnLines.unitCost,
      stockValue: desktopPurchaseReturnLines.stockValue,
    })
    .from(desktopPurchaseReturnLines)
    .innerJoin(items, eq(items.id, desktopPurchaseReturnLines.itemId))
    .innerJoin(warehouses, eq(warehouses.id, desktopPurchaseReturnLines.warehouseId))
    .where(eq(desktopPurchaseReturnLines.purchaseReturnId, purchaseReturn.id));
  return {
    ...purchaseReturn,
    subtotal: toNumber(purchaseReturn.subtotal),
    discountTotal: toNumber(purchaseReturn.discountTotal),
    taxTotal: toNumber(purchaseReturn.taxTotal),
    grandTotal: toNumber(purchaseReturn.grandTotal),
    stockValue: toNumber(purchaseReturn.stockValue),
    lines: lines.map((line) => ({
      ...line,
      itemName: line.itemName ?? line.itemCode,
      warehouseName: line.warehouseName ?? "-",
      invoicedQuantity: toNumber(line.invoicedQuantity),
      previouslyReturnedQuantity: toNumber(line.previouslyReturnedQuantity),
      returnQuantity: toNumber(line.returnQuantity),
      availableQuantity: toNumber(line.availableQuantity),
      unitPrice: toNumber(line.unitPrice),
      discountAmount: toNumber(line.discountAmount),
      taxAmount: toNumber(line.taxAmount),
      lineTotal: toNumber(line.lineTotal),
      unitCost: toNumber(line.unitCost),
      stockValue: toNumber(line.stockValue),
    })),
  };
}

export async function getDesktopPurchaseInvoice(organizationId: string, number: string) {
  const { db } = getDesktopDrizzle();
  const [invoice] = await db
    .select({
      id: desktopPurchaseInvoices.id,
      number: desktopPurchaseInvoices.number,
      receiptNumber: desktopPurchaseReceipts.number,
      orderNumber: desktopPurchaseOrders.number,
      invoiceDate: desktopPurchaseInvoices.invoiceDate,
      status: desktopPurchaseInvoices.status,
      paymentStatus: desktopPurchaseInvoices.paymentStatus,
      supplierName: businessPartners.nameAr,
      supplierInvoiceNumber: desktopPurchaseInvoices.supplierInvoiceNumber,
      subtotal: desktopPurchaseInvoices.subtotal,
      discountTotal: desktopPurchaseInvoices.discountTotal,
      taxTotal: desktopPurchaseInvoices.taxTotal,
      grandTotal: desktopPurchaseInvoices.grandTotal,
      notes: desktopPurchaseInvoices.notes,
    })
    .from(desktopPurchaseInvoices)
    .innerJoin(desktopPurchaseReceipts, eq(desktopPurchaseReceipts.id, desktopPurchaseInvoices.purchaseReceiptId))
    .innerJoin(desktopPurchaseOrders, eq(desktopPurchaseOrders.id, desktopPurchaseInvoices.purchaseOrderId))
    .innerJoin(businessPartners, eq(businessPartners.id, desktopPurchaseInvoices.supplierId))
    .where(sql`${desktopPurchaseInvoices.organizationId} = ${organizationId} AND ${desktopPurchaseInvoices.number} = ${number}`)
    .limit(1);
  if (!invoice) return null;

  const lines = await db
    .select({
      itemCode: desktopPurchaseInvoiceLines.itemCode,
      itemName: items.nameAr,
      externalCodes: desktopPurchaseInvoiceLines.externalCodes,
      quantity: desktopPurchaseInvoiceLines.quantity,
      unitPrice: desktopPurchaseInvoiceLines.unitPrice,
      discountAmount: desktopPurchaseInvoiceLines.discountAmount,
      taxAmount: desktopPurchaseInvoiceLines.taxAmount,
      lineTotal: desktopPurchaseInvoiceLines.lineTotal,
    })
    .from(desktopPurchaseInvoiceLines)
    .innerJoin(items, eq(items.id, desktopPurchaseInvoiceLines.itemId))
    .where(eq(desktopPurchaseInvoiceLines.purchaseInvoiceId, invoice.id));

  return {
    ...invoice,
    subtotal: toNumber(invoice.subtotal),
    discountTotal: toNumber(invoice.discountTotal),
    taxTotal: toNumber(invoice.taxTotal),
    grandTotal: toNumber(invoice.grandTotal),
    lines: lines.map((line) => ({
      ...line,
      itemName: line.itemName ?? line.itemCode,
      quantity: toNumber(line.quantity),
      unitPrice: toNumber(line.unitPrice),
      discountAmount: toNumber(line.discountAmount),
      taxAmount: toNumber(line.taxAmount),
      lineTotal: toNumber(line.lineTotal),
    })),
  };
}

export async function listDesktopStockBalances(organizationId: string) {
  const rows = await getDesktopDrizzle().db
    .select({
      itemCode: items.code,
      itemName: items.nameAr,
      warehouseName: warehouses.nameAr,
      quantity: itemBalances.quantity,
      avgCost: itemBalances.avgCost,
      minStock: items.minStock,
    })
    .from(itemBalances)
    .innerJoin(items, eq(items.id, itemBalances.itemId))
    .innerJoin(warehouses, eq(warehouses.id, itemBalances.warehouseId))
    .where(eq(items.organizationId, organizationId))
    .orderBy(sql`${items.code} ASC, ${warehouses.nameAr} ASC`);

  return rows.map((row): DesktopStockBalanceRow => {
    const quantity = toNumber(row.quantity);
    const avgCost = toNumber(row.avgCost);
    const minStock = toNumber(row.minStock);
    return {
      itemCode: row.itemCode,
      itemName: row.itemName ?? row.itemCode,
      warehouseName: row.warehouseName,
      quantity,
      avgCost,
      value: quantity * avgCost,
      minStock,
      status: quantity <= 0 ? "OUT" : minStock > 0 && quantity <= minStock ? "LOW" : "OK",
    };
  });
}

export async function listDesktopStockMovements(organizationId: string) {
  const rows = await getDesktopDrizzle().db
    .select({
      createdAt: desktopStockMovements.createdAt,
      itemCode: items.code,
      itemName: items.nameAr,
      warehouseName: warehouses.nameAr,
      direction: desktopStockMovements.direction,
      quantity: desktopStockMovements.quantity,
      unitCost: desktopStockMovements.unitCost,
      valueChange: desktopStockMovements.valueChange,
      sourceType: desktopStockMovements.sourceType,
      sourceNumber: desktopStockMovements.sourceNumber,
    })
    .from(desktopStockMovements)
    .innerJoin(items, eq(items.id, desktopStockMovements.itemId))
    .innerJoin(warehouses, eq(warehouses.id, desktopStockMovements.warehouseId))
    .where(eq(desktopStockMovements.organizationId, organizationId))
    .orderBy(sql`${desktopStockMovements.createdAt} DESC`)
    .limit(200);

  return rows.map((row): DesktopStockMovementRow => ({
    createdAt: Number(row.createdAt ?? 0),
    itemCode: row.itemCode,
    itemName: row.itemName ?? row.itemCode,
    warehouseName: row.warehouseName,
    direction: row.direction,
    quantity: toNumber(row.quantity),
    unitCost: toNumber(row.unitCost),
    valueChange: toNumber(row.valueChange),
    sourceType: row.sourceType,
    sourceNumber: row.sourceNumber,
  }));
}

export async function listDesktopStockTransfers(organizationId: string) {
  const rows = await getDesktopDrizzle().db
    .select({
      number: desktopStockTransfers.number,
      transferDate: desktopStockTransfers.transferDate,
      status: desktopStockTransfers.status,
      totalQuantity: desktopStockTransfers.totalQuantity,
      totalValue: desktopStockTransfers.totalValue,
    })
    .from(desktopStockTransfers)
    .where(eq(desktopStockTransfers.organizationId, organizationId))
    .orderBy(sql`${desktopStockTransfers.createdAt} DESC`);

  return rows.map((row): DesktopStockTransferRow => ({
    ...row,
    totalQuantity: toNumber(row.totalQuantity),
    totalValue: toNumber(row.totalValue),
  }));
}

export async function getDesktopStockTransfer(organizationId: string, number: string) {
  const { db } = getDesktopDrizzle();
  const [transfer] = await db
    .select({
      id: desktopStockTransfers.id,
      number: desktopStockTransfers.number,
      transferDate: desktopStockTransfers.transferDate,
      status: desktopStockTransfers.status,
      totalQuantity: desktopStockTransfers.totalQuantity,
      totalValue: desktopStockTransfers.totalValue,
      notes: desktopStockTransfers.notes,
    })
    .from(desktopStockTransfers)
    .where(sql`${desktopStockTransfers.organizationId} = ${organizationId} AND ${desktopStockTransfers.number} = ${number}`)
    .limit(1);
  if (!transfer) return null;

  const [lineRows, warehouseRows] = await Promise.all([
    db
      .select({
        itemCode: desktopStockTransferLines.itemCode,
        itemName: items.nameAr,
        fromWarehouseId: desktopStockTransferLines.fromWarehouseId,
        toWarehouseId: desktopStockTransferLines.toWarehouseId,
        externalCodes: desktopStockTransferLines.externalCodes,
        quantity: desktopStockTransferLines.quantity,
        availableQuantity: desktopStockTransferLines.availableQuantity,
        unitCost: desktopStockTransferLines.unitCost,
        lineValue: desktopStockTransferLines.lineValue,
      })
      .from(desktopStockTransferLines)
      .innerJoin(items, eq(items.id, desktopStockTransferLines.itemId))
      .where(eq(desktopStockTransferLines.stockTransferId, transfer.id)),
    db
      .select({ id: warehouses.id, nameAr: warehouses.nameAr })
      .from(warehouses)
      .where(eq(warehouses.organizationId, organizationId)),
  ]);

  const warehouseById = new Map(warehouseRows.map((row) => [row.id, row.nameAr]));
  return {
    number: transfer.number,
    transferDate: transfer.transferDate,
    status: transfer.status,
    totalQuantity: toNumber(transfer.totalQuantity),
    totalValue: toNumber(transfer.totalValue),
    notes: transfer.notes,
    lines: lineRows.map((line) => ({
      itemCode: line.itemCode,
      itemName: line.itemName ?? line.itemCode,
      fromWarehouseName: warehouseById.get(line.fromWarehouseId) ?? "-",
      toWarehouseName: warehouseById.get(line.toWarehouseId) ?? "-",
      externalCodes: line.externalCodes,
      quantity: toNumber(line.quantity),
      availableQuantity: toNumber(line.availableQuantity),
      unitCost: toNumber(line.unitCost),
      lineValue: toNumber(line.lineValue),
    })),
  } satisfies DesktopStockTransferDetail;
}

export async function listDesktopStockAdjustments(organizationId: string) {
  const rows = await getDesktopDrizzle().db
    .select({
      number: desktopStockAdjustments.number,
      adjustmentDate: desktopStockAdjustments.adjustmentDate,
      status: desktopStockAdjustments.status,
      reason: desktopStockAdjustments.reason,
      totalValue: desktopStockAdjustments.totalValue,
    })
    .from(desktopStockAdjustments)
    .where(eq(desktopStockAdjustments.organizationId, organizationId))
    .orderBy(sql`${desktopStockAdjustments.createdAt} DESC`);

  return rows.map((row): DesktopStockAdjustmentRow => ({
    ...row,
    totalValue: toNumber(row.totalValue),
  }));
}

export async function getDesktopStockAdjustment(organizationId: string, number: string) {
  const { db } = getDesktopDrizzle();
  const [adjustment] = await db
    .select({
      id: desktopStockAdjustments.id,
      number: desktopStockAdjustments.number,
      adjustmentDate: desktopStockAdjustments.adjustmentDate,
      status: desktopStockAdjustments.status,
      reason: desktopStockAdjustments.reason,
      notes: desktopStockAdjustments.notes,
      totalValue: desktopStockAdjustments.totalValue,
    })
    .from(desktopStockAdjustments)
    .where(sql`${desktopStockAdjustments.organizationId} = ${organizationId} AND ${desktopStockAdjustments.number} = ${number}`)
    .limit(1);
  if (!adjustment) return null;

  const lines = await db
    .select({
      itemCode: desktopStockAdjustmentLines.itemCode,
      itemName: items.nameAr,
      warehouseName: warehouses.nameAr,
      externalCodes: desktopStockAdjustmentLines.externalCodes,
      mode: desktopStockAdjustmentLines.mode,
      enteredValue: desktopStockAdjustmentLines.enteredValue,
      availableQuantity: desktopStockAdjustmentLines.availableQuantity,
      deltaQuantity: desktopStockAdjustmentLines.deltaQuantity,
      unitCost: desktopStockAdjustmentLines.unitCost,
      lineValue: desktopStockAdjustmentLines.lineValue,
    })
    .from(desktopStockAdjustmentLines)
    .innerJoin(items, eq(items.id, desktopStockAdjustmentLines.itemId))
    .innerJoin(warehouses, eq(warehouses.id, desktopStockAdjustmentLines.warehouseId))
    .where(eq(desktopStockAdjustmentLines.stockAdjustmentId, adjustment.id));

  return {
    number: adjustment.number,
    adjustmentDate: adjustment.adjustmentDate,
    status: adjustment.status,
    reason: adjustment.reason,
    notes: adjustment.notes,
    totalValue: toNumber(adjustment.totalValue),
    lines: lines.map((line) => ({
      itemCode: line.itemCode,
      itemName: line.itemName ?? line.itemCode,
      warehouseName: line.warehouseName,
      externalCodes: line.externalCodes,
      mode: line.mode,
      enteredValue: toNumber(line.enteredValue),
      availableQuantity: toNumber(line.availableQuantity),
      deltaQuantity: toNumber(line.deltaQuantity),
      unitCost: toNumber(line.unitCost),
      lineValue: toNumber(line.lineValue),
    })),
  } satisfies DesktopStockAdjustmentDetail;
}

export async function listDesktopReorderAlerts(organizationId: string) {
  const [itemRows, balanceRows] = await Promise.all([
    getDesktopDrizzle().db
      .select({
        id: items.id,
        code: items.code,
        nameAr: items.nameAr,
        nameEn: items.nameEn,
        minStock: items.minStock,
        maxStock: items.maxStock,
      })
      .from(items)
      .where(sql`${items.organizationId} = ${organizationId} AND ${items.isActive} = 1`)
      .orderBy(sql`${items.code} ASC`),
    getDesktopDrizzle().db
      .select({
        itemId: itemBalances.itemId,
        quantity: sql<number>`COALESCE(SUM(${itemBalances.quantity}), 0)`,
      })
      .from(itemBalances)
      .innerJoin(items, eq(items.id, itemBalances.itemId))
      .where(eq(items.organizationId, organizationId))
      .groupBy(itemBalances.itemId),
  ]);

  const quantityByItem = new Map(balanceRows.map((row) => [row.itemId, toNumber(row.quantity)]));
  return itemRows
    .map((item): DesktopReorderAlertRow | null => {
      const onHand = quantityByItem.get(item.id) ?? 0;
      const minStock = toNumber(item.minStock);
      const maxStock = item.maxStock == null ? null : toNumber(item.maxStock);
      if (minStock <= 0 || onHand > minStock) return null;
      const suggestedQuantity = maxStock && maxStock > onHand ? maxStock - onHand : Math.max(minStock - onHand, 0);
      return {
        itemCode: item.code,
        itemName: item.nameAr ?? item.nameEn ?? item.code,
        onHand,
        minStock,
        maxStock,
        suggestedQuantity,
        status: onHand <= 0 ? "OUT" : "LOW",
      };
    })
    .filter((row): row is DesktopReorderAlertRow => row !== null)
    .sort((a, b) => a.onHand - b.onHand || a.itemCode.localeCompare(b.itemCode));
}

export async function listDesktopInventoryItems(organizationId: string) {
  const { db } = getDesktopDrizzle();
  const [itemRows, codeRows, balanceRows] = await Promise.all([
    db
      .select({
        id: items.id,
        code: items.code,
        nameAr: items.nameAr,
        nameEn: items.nameEn,
        sellPrice: items.sellPrice,
        minStock: items.minStock,
        maxStock: items.maxStock,
        isActive: items.isActive,
      })
      .from(items)
      .where(eq(items.organizationId, organizationId))
      .orderBy(sql`${items.code} ASC`),
    db
      .select({
        itemId: itemCodes.itemId,
        count: sql<number>`COUNT(${itemCodes.id})`,
      })
      .from(itemCodes)
      .where(eq(itemCodes.organizationId, organizationId))
      .groupBy(itemCodes.itemId),
    db
      .select({
        itemId: itemBalances.itemId,
        quantity: sql<number>`COALESCE(SUM(${itemBalances.quantity}), 0)`,
        value: sql<number>`COALESCE(SUM(${itemBalances.quantity} * ${itemBalances.avgCost} / 10000), 0)`,
      })
      .from(itemBalances)
      .innerJoin(items, eq(items.id, itemBalances.itemId))
      .where(eq(items.organizationId, organizationId))
      .groupBy(itemBalances.itemId),
  ]);

  const codeCountByItem = new Map(codeRows.map((row) => [row.itemId, Number(row.count ?? 0)]));
  const balanceByItem = new Map(balanceRows.map((row) => [row.itemId, { quantity: toNumber(row.quantity), value: toNumber(row.value) }]));
  return itemRows.map((item): DesktopInventoryItemRow => {
    const balance = balanceByItem.get(item.id) ?? { quantity: 0, value: 0 };
    return {
      code: item.code,
      name: item.nameAr ?? item.nameEn ?? item.code,
      sellPrice: toNumber(item.sellPrice),
      minStock: toNumber(item.minStock),
      maxStock: item.maxStock == null ? null : toNumber(item.maxStock),
      codeCount: codeCountByItem.get(item.id) ?? 0,
      onHand: balance.quantity,
      stockValue: balance.value,
      isActive: Boolean(item.isActive),
    };
  });
}

export async function getDesktopInventoryItem(organizationId: string, code: string) {
  const { db } = getDesktopDrizzle();
  const [item] = await db
    .select({
      id: items.id,
      code: items.code,
      nameAr: items.nameAr,
      nameEn: items.nameEn,
      sellPrice: items.sellPrice,
      minStock: items.minStock,
      maxStock: items.maxStock,
      description: items.description,
      image: items.image,
      isActive: items.isActive,
    })
    .from(items)
    .where(sql`${items.organizationId} = ${organizationId} AND ${items.code} = ${code}`)
    .limit(1);
  if (!item) return null;

  const [codes, stockRows] = await Promise.all([
    db
      .select({ codeType: itemCodes.codeType, code: itemCodes.code, isPrimary: itemCodes.isPrimary })
      .from(itemCodes)
      .where(eq(itemCodes.itemId, item.id))
      .orderBy(sql`${itemCodes.isPrimary} DESC, ${itemCodes.code} ASC`),
    db
      .select({
        warehouseName: warehouses.nameAr,
        quantity: itemBalances.quantity,
        avgCost: itemBalances.avgCost,
      })
      .from(itemBalances)
      .innerJoin(warehouses, eq(warehouses.id, itemBalances.warehouseId))
      .where(eq(itemBalances.itemId, item.id))
      .orderBy(sql`${warehouses.nameAr} ASC`),
  ]);

  const stock = stockRows.map((row) => {
    const quantity = toNumber(row.quantity);
    const avgCost = toNumber(row.avgCost);
    return {
      warehouseName: row.warehouseName,
      quantity,
      avgCost,
      value: quantity * avgCost,
    };
  });

  return {
    id: item.id,
    code: item.code,
    nameAr: item.nameAr,
    nameEn: item.nameEn,
    sellPrice: toNumber(item.sellPrice),
    minStock: toNumber(item.minStock),
    maxStock: item.maxStock == null ? null : toNumber(item.maxStock),
    description: item.description,
    image: item.image,
    isActive: Boolean(item.isActive),
    codes: codes.map((row) => ({ codeType: row.codeType, code: row.code, isPrimary: Boolean(row.isPrimary) })),
    stock,
    totalQuantity: stock.reduce((sum, row) => sum + row.quantity, 0),
    totalValue: stock.reduce((sum, row) => sum + row.value, 0),
  } satisfies DesktopInventoryItemDetail;
}

export async function getDesktopPurchaseReceipt(organizationId: string, number: string) {
  const { db } = getDesktopDrizzle();
  const [receipt] = await db
    .select({
      id: desktopPurchaseReceipts.id,
      number: desktopPurchaseReceipts.number,
      orderNumber: desktopPurchaseOrders.number,
      receiptDate: desktopPurchaseReceipts.receiptDate,
      status: desktopPurchaseReceipts.status,
      supplierName: businessPartners.nameAr,
      warehouseName: warehouses.nameAr,
      totalQuantity: desktopPurchaseReceipts.totalQuantity,
      totalValue: desktopPurchaseReceipts.totalValue,
      notes: desktopPurchaseReceipts.notes,
    })
    .from(desktopPurchaseReceipts)
    .innerJoin(desktopPurchaseOrders, eq(desktopPurchaseOrders.id, desktopPurchaseReceipts.purchaseOrderId))
    .innerJoin(businessPartners, eq(businessPartners.id, desktopPurchaseReceipts.supplierId))
    .innerJoin(warehouses, eq(warehouses.id, desktopPurchaseReceipts.warehouseId))
    .where(sql`${desktopPurchaseReceipts.organizationId} = ${organizationId} AND ${desktopPurchaseReceipts.number} = ${number}`)
    .limit(1);
  if (!receipt) return null;

  const lines = await db
    .select({
      itemCode: desktopPurchaseReceiptLines.itemCode,
      itemName: items.nameAr,
      externalCodes: desktopPurchaseReceiptLines.externalCodes,
      orderedQuantity: desktopPurchaseReceiptLines.orderedQuantity,
      previouslyReceivedQuantity: desktopPurchaseReceiptLines.previouslyReceivedQuantity,
      receivedQuantity: desktopPurchaseReceiptLines.receivedQuantity,
      availableQuantity: desktopPurchaseReceiptLines.availableQuantity,
      unitCost: desktopPurchaseReceiptLines.unitCost,
      lineValue: desktopPurchaseReceiptLines.lineValue,
    })
    .from(desktopPurchaseReceiptLines)
    .innerJoin(items, eq(items.id, desktopPurchaseReceiptLines.itemId))
    .where(eq(desktopPurchaseReceiptLines.purchaseReceiptId, receipt.id));

  return {
    ...receipt,
    totalQuantity: toNumber(receipt.totalQuantity),
    totalValue: toNumber(receipt.totalValue),
    lines: lines.map((line) => ({
      ...line,
      itemName: line.itemName ?? line.itemCode,
      orderedQuantity: toNumber(line.orderedQuantity),
      previouslyReceivedQuantity: toNumber(line.previouslyReceivedQuantity),
      receivedQuantity: toNumber(line.receivedQuantity),
      availableQuantity: toNumber(line.availableQuantity),
      unitCost: toNumber(line.unitCost),
      lineValue: toNumber(line.lineValue),
    })),
  };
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

export type DesktopBusinessPartnerRow = {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string | null;
  phone: string | null;
  email: string | null;
  taxNumber: string | null;
  type: "SUPPLIER" | "CUSTOMER";
  isActive: boolean;
};

export type DesktopWarehouseRow = {
  id: string;
  code: string;
  nameAr: string;
  location: string | null;
  isActive: boolean;
};

export type DesktopTrialBalanceRow = {
  accountCode: string;
  accountName: string;
  accountType: string;
  totalDebit: number;
  totalCredit: number;
  balance: number;
  normalBalance: "DEBIT" | "CREDIT";
};

export type DesktopIncomeStatementSection = {
  label: string;
  rows: { accountCode: string; accountName: string; amount: number }[];
  total: number;
};

export async function listDesktopBusinessPartners(organizationId: string, type?: "SUPPLIER" | "CUSTOMER") {
  const { db } = getDesktopDrizzle();
  const rows = await db
    .select({
      id: businessPartners.id,
      code: businessPartners.code,
      nameAr: businessPartners.nameAr,
      nameEn: businessPartners.nameEn,
      phone: businessPartners.phone,
      email: businessPartners.email,
      taxNumber: businessPartners.taxNumber,
      type: businessPartners.type,
      isActive: businessPartners.isActive,
    })
    .from(businessPartners)
    .where(
      type
        ? sql`${businessPartners.organizationId} = ${organizationId} AND ${businessPartners.type} = ${type}`
        : eq(businessPartners.organizationId, organizationId),
    )
    .orderBy(sql`${businessPartners.code} ASC`);

  return rows.map((row): DesktopBusinessPartnerRow => ({
    ...row,
    type: row.type as "SUPPLIER" | "CUSTOMER",
    isActive: Boolean(row.isActive),
  }));
}

export async function getDesktopBusinessPartner(organizationId: string, id: string) {
  const { db } = getDesktopDrizzle();
  const [row] = await db
    .select()
    .from(businessPartners)
    .where(sql`${businessPartners.organizationId} = ${organizationId} AND ${businessPartners.id} = ${id}`)
    .limit(1);
  if (!row) return null;
  return {
    ...row,
    type: row.type as "SUPPLIER" | "CUSTOMER",
    isActive: Boolean(row.isActive),
  };
}

export async function listDesktopWarehouses(organizationId: string) {
  const { db } = getDesktopDrizzle();
  const rows = await db
    .select({
      id: warehouses.id,
      code: warehouses.code,
      nameAr: warehouses.nameAr,
      location: warehouses.location,
      isActive: warehouses.isActive,
    })
    .from(warehouses)
    .where(eq(warehouses.organizationId, organizationId))
    .orderBy(sql`${warehouses.code} ASC`);

  return rows.map((row): DesktopWarehouseRow => ({ ...row, isActive: Boolean(row.isActive) }));
}

export async function getDesktopTrialBalance(organizationId: string) {
  const { db } = getDesktopDrizzle();
  const rows = await db
    .select({
      code: desktopAccounts.code,
      nameAr: desktopAccounts.nameAr,
      type: desktopAccounts.type,
      totalDebit: sql<number>`COALESCE(SUM(${desktopJournalEntryLines.debit}), 0)`,
      totalCredit: sql<number>`COALESCE(SUM(${desktopJournalEntryLines.credit}), 0)`,
    })
    .from(desktopAccounts)
    .leftJoin(
      desktopJournalEntryLines,
      sql`${desktopJournalEntryLines.accountId} = ${desktopAccounts.id}`,
    )
    .leftJoin(
      desktopJournalEntries,
      sql`${desktopJournalEntries.id} = ${desktopJournalEntryLines.journalEntryId} AND ${desktopJournalEntries.status} = 'POSTED'`,
    )
    .where(eq(desktopAccounts.organizationId, organizationId))
    .groupBy(desktopAccounts.id, desktopAccounts.code, desktopAccounts.nameAr, desktopAccounts.type)
    .orderBy(sql`${desktopAccounts.code} ASC`);

  const CREDIT_NORMAL = new Set(["LIABILITY", "EQUITY", "REVENUE"]);
  return rows.map((row): DesktopTrialBalanceRow => {
    const debit = toNumber(row.totalDebit);
    const credit = toNumber(row.totalCredit);
    const normalBalance = CREDIT_NORMAL.has(row.type) ? "CREDIT" : "DEBIT";
    const balance = normalBalance === "DEBIT" ? debit - credit : credit - debit;
    return {
      accountCode: row.code,
      accountName: row.nameAr,
      accountType: row.type,
      totalDebit: debit,
      totalCredit: credit,
      balance,
      normalBalance,
    };
  });
}

export async function getDesktopIncomeStatement(organizationId: string) {
  const trialBalance = await getDesktopTrialBalance(organizationId);
  const revenues = trialBalance.filter((r) => r.accountType === "REVENUE");
  const expenses = trialBalance.filter((r) => r.accountType === "EXPENSE");
  const totalRevenue = revenues.reduce((sum, r) => sum + r.balance, 0);
  const totalExpenses = expenses.reduce((sum, r) => sum + r.balance, 0);
  return {
    revenues: { label: "الإيرادات", rows: revenues.map((r) => ({ accountCode: r.accountCode, accountName: r.accountName, amount: r.balance })), total: totalRevenue } satisfies DesktopIncomeStatementSection,
    expenses: { label: "المصروفات", rows: expenses.map((r) => ({ accountCode: r.accountCode, accountName: r.accountName, amount: r.balance })), total: totalExpenses } satisfies DesktopIncomeStatementSection,
    netIncome: totalRevenue - totalExpenses,
  };
}

export async function getDesktopBalanceSheet(organizationId: string) {
  const trialBalance = await getDesktopTrialBalance(organizationId);
  const assets = trialBalance.filter((r) => r.accountType === "ASSET");
  const liabilities = trialBalance.filter((r) => r.accountType === "LIABILITY");
  const equity = trialBalance.filter((r) => r.accountType === "EQUITY");
  const netIncome = (await getDesktopIncomeStatement(organizationId)).netIncome;
  const totalAssets = assets.reduce((sum, r) => sum + r.balance, 0);
  const totalLiabilities = liabilities.reduce((sum, r) => sum + r.balance, 0);
  const totalEquity = equity.reduce((sum, r) => sum + r.balance, 0) + netIncome;
  return {
    assets: { label: "الأصول", rows: assets.map((r) => ({ accountCode: r.accountCode, accountName: r.accountName, amount: r.balance })), total: totalAssets } satisfies DesktopIncomeStatementSection,
    liabilities: { label: "الالتزامات", rows: liabilities.map((r) => ({ accountCode: r.accountCode, accountName: r.accountName, amount: r.balance })), total: totalLiabilities } satisfies DesktopIncomeStatementSection,
    equity: { label: "حقوق الملكية", rows: equity.map((r) => ({ accountCode: r.accountCode, accountName: r.accountName, amount: r.balance })), total: totalEquity } satisfies DesktopIncomeStatementSection,
    totalLiabilitiesAndEquity: totalLiabilities + totalEquity,
    netIncome,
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
