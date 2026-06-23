import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
  type AnySQLiteColumn,
} from "drizzle-orm/sqlite-core";

const id = () => text("id").primaryKey().$defaultFn(() => randomUUID());
const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });
const now = () => timestamp("created_at").notNull().default(sql`(CAST(unixepoch('subsec') * 1000 AS INTEGER))`);
const updatedAt = () => timestamp("updated_at").notNull().default(sql`(CAST(unixepoch('subsec') * 1000 AS INTEGER))`);
const active = () => integer("is_active", { mode: "boolean" }).notNull().default(true);
const scaled = (name: string) => integer(name, { mode: "number" });

export const desktopMeta = sqliteTable("desktop_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: updatedAt(),
});

export const users = sqliteTable(
  "users",
  {
    id: id(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    username: text("username"),
    passwordHash: text("password_hash").notNull(),
    role: text("role").notNull().default("employee"),
    avatarUrl: text("avatar_url"),
    title: text("title"),
    isActive: active(),
    hiredAt: timestamp("hired_at").default(sql`(CAST(unixepoch('subsec') * 1000 AS INTEGER))`),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("users_email_idx").on(table.email),
    uniqueIndex("users_username_idx").on(table.username),
  ],
);

export const organizations = sqliteTable(
  "organizations",
  {
    id: id(),
    nameAr: text("name_ar").notNull(),
    nameEn: text("name_en").notNull().default("My Company"),
    legalName: text("legal_name"),
    slug: text("slug"),
    address: text("address"),
    phone: text("phone"),
    email: text("email"),
    taxNumber: text("tax_number"),
    logo: text("logo"),
    baseCurrencyId: text("base_currency_id"),
    fiscalYearStart: text("fiscal_year_start"),
    vatRate: scaled("vat_rate").notNull().default(140_000),
    status: text("status").notNull().default("active"),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [uniqueIndex("organizations_slug_idx").on(table.slug)],
);

export const organizationMembers = sqliteTable(
  "organization_members",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("viewer"),
    isActive: active(),
    joinedAt: timestamp("joined_at").notNull().default(sql`(CAST(unixepoch('subsec') * 1000 AS INTEGER))`),
  },
  (table) => [
    uniqueIndex("organization_members_unique").on(table.organizationId, table.userId),
    index("organization_members_user_idx").on(table.userId),
  ],
);

export const currencies = sqliteTable(
  "currencies",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    nameAr: text("name_ar").notNull(),
    nameEn: text("name_en").notNull(),
    symbol: text("symbol").notNull(),
    isBase: integer("is_base", { mode: "boolean" }).notNull().default(false),
    exchangeRate: scaled("exchange_rate").notNull().default(10_000),
    isActive: active(),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [uniqueIndex("currencies_org_code_idx").on(table.organizationId, table.code)],
);

export const unitsOfMeasure = sqliteTable(
  "units_of_measure",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    nameAr: text("name_ar").notNull(),
    nameEn: text("name_en").notNull(),
    isActive: active(),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [uniqueIndex("uom_org_code_idx").on(table.organizationId, table.code)],
);

export const warehouses = sqliteTable(
  "warehouses",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    nameAr: text("name_ar").notNull(),
    nameEn: text("name_en"),
    type: text("type").notNull().default("WAREHOUSE"),
    parentId: text("parent_id").references((): AnySQLiteColumn => warehouses.id, { onDelete: "restrict" }),
    location: text("location"),
    manager: text("manager"),
    isActive: active(),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("warehouses_org_code_idx").on(table.organizationId, table.code),
    index("warehouses_parent_idx").on(table.parentId),
    check("warehouses_type_check", sql`${table.type} IN ('WAREHOUSE', 'ZONE', 'RACK', 'SHELF', 'BOX', 'BIN')`),
  ],
);

export const itemCategories = sqliteTable(
  "item_categories",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    nameAr: text("name_ar").notNull(),
    nameEn: text("name_en"),
    parentId: text("parent_id").references((): AnySQLiteColumn => itemCategories.id, { onDelete: "restrict" }),
    isActive: active(),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("item_categories_org_code_idx").on(table.organizationId, table.code),
    index("item_categories_parent_idx").on(table.parentId),
  ],
);

export const items = sqliteTable(
  "items",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    nameAr: text("name_ar"),
    nameEn: text("name_en"),
    categoryId: text("category_id").references(() => itemCategories.id, { onDelete: "restrict" }),
    uomId: text("uom_id").references(() => unitsOfMeasure.id, { onDelete: "restrict" }),
    costMethod: text("cost_method").notNull().default("WAC"),
    sellPrice: scaled("sell_price").notNull().default(0),
    minStock: scaled("min_stock").notNull().default(0),
    maxStock: scaled("max_stock"),
    isPerishable: integer("is_perishable", { mode: "boolean" }).notNull().default(false),
    shelfLifeDays: integer("shelf_life_days"),
    description: text("description"),
    image: text("image"),
    isActive: active(),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("items_org_code_idx").on(table.organizationId, table.code),
    check("items_cost_method_check", sql`${table.costMethod} IN ('WAC', 'FIFO')`),
    check("items_shelf_life_check", sql`${table.shelfLifeDays} IS NULL OR ${table.shelfLifeDays} > 0`),
  ],
);

export const itemCodes = sqliteTable(
  "item_codes",
  {
    id: id(),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    codeType: text("code_type").notNull(),
    code: text("code").notNull(),
    normalizedCode: text("normalized_code").notNull(),
    isPrimary: integer("is_primary", { mode: "boolean" }).notNull().default(false),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("item_codes_unique").on(table.itemId, table.codeType, table.code),
    uniqueIndex("item_codes_org_norm_idx").on(table.organizationId, table.normalizedCode),
  ],
);

export const itemBalances = sqliteTable(
  "item_balances",
  {
    id: id(),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    warehouseId: text("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict" }),
    quantity: scaled("quantity").notNull().default(0),
    avgCost: scaled("avg_cost").notNull().default(0),
    updatedAt: updatedAt(),
  },
  (table) => [uniqueIndex("item_balances_unique").on(table.itemId, table.warehouseId)],
);

export const businessPartners = sqliteTable(
  "business_partners",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    code: text("code").notNull(),
    nameAr: text("name_ar").notNull(),
    nameEn: text("name_en"),
    phone: text("phone"),
    email: text("email"),
    taxNumber: text("tax_number"),
    isActive: active(),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("business_partners_org_code_idx").on(table.organizationId, table.code),
    index("business_partners_org_type_idx").on(table.organizationId, table.type),
    check("business_partners_type_check", sql`${table.type} IN ('SUPPLIER', 'CUSTOMER')`),
  ],
);

export const desktopPurchaseOrders = sqliteTable(
  "desktop_purchase_orders",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    supplierId: text("supplier_id")
      .notNull()
      .references(() => businessPartners.id, { onDelete: "restrict" }),
    warehouseId: text("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict" }),
    orderDate: text("order_date").notNull(),
    status: text("status").notNull().default("DRAFT"),
    notes: text("notes"),
    subtotal: scaled("subtotal").notNull().default(0),
    shippingTotal: scaled("shipping_total").notNull().default(0),
    discountTotal: scaled("discount_total").notNull().default(0),
    taxTotal: scaled("tax_total").notNull().default(0),
    grandTotal: scaled("grand_total").notNull().default(0),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    confirmedAt: timestamp("confirmed_at"),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("desktop_purchase_orders_org_number_idx").on(table.organizationId, table.number),
    index("desktop_purchase_orders_supplier_idx").on(table.supplierId),
    check("desktop_purchase_orders_status_check", sql`${table.status} IN ('DRAFT', 'CONFIRMED', 'CANCELLED')`),
  ],
);

export const desktopPurchaseOrderLines = sqliteTable(
  "desktop_purchase_order_lines",
  {
    id: id(),
    purchaseOrderId: text("purchase_order_id")
      .notNull()
      .references(() => desktopPurchaseOrders.id, { onDelete: "cascade" }),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "restrict" }),
    itemCode: text("item_code").notNull(),
    externalCodes: text("external_codes", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
    quantity: scaled("quantity").notNull(),
    availableQuantity: scaled("available_quantity").notNull().default(0),
    lastPurchasePrice: scaled("last_purchase_price").notNull().default(0),
    unitPrice: scaled("unit_price").notNull().default(0),
    shippingPerUnit: scaled("shipping_per_unit").notNull().default(0),
    discountPerUnit: scaled("discount_per_unit").notNull().default(0),
    taxAmount: scaled("tax_amount").notNull().default(0),
    lineTotal: scaled("line_total").notNull().default(0),
    createdAt: now(),
  },
  (table) => [
    index("desktop_purchase_order_lines_order_idx").on(table.purchaseOrderId),
    check("desktop_purchase_order_lines_qty_check", sql`${table.quantity} > 0`),
  ],
);

export const desktopPurchaseReceipts = sqliteTable(
  "desktop_purchase_receipts",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    purchaseOrderId: text("purchase_order_id")
      .notNull()
      .references(() => desktopPurchaseOrders.id, { onDelete: "restrict" }),
    supplierId: text("supplier_id")
      .notNull()
      .references(() => businessPartners.id, { onDelete: "restrict" }),
    warehouseId: text("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict" }),
    receiptDate: text("receipt_date").notNull(),
    status: text("status").notNull().default("DRAFT"),
    notes: text("notes"),
    totalQuantity: scaled("total_quantity").notNull().default(0),
    totalValue: scaled("total_value").notNull().default(0),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    confirmedAt: timestamp("confirmed_at"),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("desktop_purchase_receipts_org_number_idx").on(table.organizationId, table.number),
    index("desktop_purchase_receipts_order_idx").on(table.purchaseOrderId),
    check("desktop_purchase_receipts_status_check", sql`${table.status} IN ('DRAFT', 'CONFIRMED', 'CANCELLED')`),
  ],
);

export const desktopPurchaseReceiptLines = sqliteTable(
  "desktop_purchase_receipt_lines",
  {
    id: id(),
    purchaseReceiptId: text("purchase_receipt_id")
      .notNull()
      .references(() => desktopPurchaseReceipts.id, { onDelete: "cascade" }),
    purchaseOrderLineId: text("purchase_order_line_id")
      .notNull()
      .references(() => desktopPurchaseOrderLines.id, { onDelete: "restrict" }),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "restrict" }),
    warehouseId: text("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict" }),
    itemCode: text("item_code").notNull(),
    externalCodes: text("external_codes", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
    orderedQuantity: scaled("ordered_quantity").notNull(),
    previouslyReceivedQuantity: scaled("previously_received_quantity").notNull().default(0),
    receivedQuantity: scaled("received_quantity").notNull(),
    availableQuantity: scaled("available_quantity").notNull().default(0),
    unitCost: scaled("unit_cost").notNull().default(0),
    lineValue: scaled("line_value").notNull().default(0),
    createdAt: now(),
  },
  (table) => [
    index("desktop_purchase_receipt_lines_receipt_idx").on(table.purchaseReceiptId),
    index("desktop_purchase_receipt_lines_order_line_idx").on(table.purchaseOrderLineId),
    check("desktop_purchase_receipt_lines_qty_check", sql`${table.receivedQuantity} > 0`),
  ],
);

export const desktopPurchaseInvoices = sqliteTable(
  "desktop_purchase_invoices",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    purchaseReceiptId: text("purchase_receipt_id")
      .notNull()
      .references(() => desktopPurchaseReceipts.id, { onDelete: "restrict" }),
    purchaseOrderId: text("purchase_order_id")
      .notNull()
      .references(() => desktopPurchaseOrders.id, { onDelete: "restrict" }),
    supplierId: text("supplier_id")
      .notNull()
      .references(() => businessPartners.id, { onDelete: "restrict" }),
    invoiceDate: text("invoice_date").notNull(),
    status: text("status").notNull().default("DRAFT"),
    paymentStatus: text("payment_status").notNull().default("UNPAID"),
    supplierInvoiceNumber: text("supplier_invoice_number"),
    notes: text("notes"),
    subtotal: scaled("subtotal").notNull().default(0),
    discountTotal: scaled("discount_total").notNull().default(0),
    taxTotal: scaled("tax_total").notNull().default(0),
    grandTotal: scaled("grand_total").notNull().default(0),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    confirmedAt: timestamp("confirmed_at"),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("desktop_purchase_invoices_org_number_idx").on(table.organizationId, table.number),
    index("desktop_purchase_invoices_receipt_idx").on(table.purchaseReceiptId),
    check("desktop_purchase_invoices_status_check", sql`${table.status} IN ('DRAFT', 'CONFIRMED', 'CANCELLED')`),
    check("desktop_purchase_invoices_payment_status_check", sql`${table.paymentStatus} IN ('UNPAID', 'PARTIAL', 'PAID')`),
  ],
);

export const desktopPurchaseInvoiceLines = sqliteTable(
  "desktop_purchase_invoice_lines",
  {
    id: id(),
    purchaseInvoiceId: text("purchase_invoice_id")
      .notNull()
      .references(() => desktopPurchaseInvoices.id, { onDelete: "cascade" }),
    purchaseReceiptLineId: text("purchase_receipt_line_id")
      .notNull()
      .references(() => desktopPurchaseReceiptLines.id, { onDelete: "restrict" }),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "restrict" }),
    itemCode: text("item_code").notNull(),
    externalCodes: text("external_codes", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
    quantity: scaled("quantity").notNull(),
    unitPrice: scaled("unit_price").notNull().default(0),
    discountAmount: scaled("discount_amount").notNull().default(0),
    taxAmount: scaled("tax_amount").notNull().default(0),
    lineTotal: scaled("line_total").notNull().default(0),
    createdAt: now(),
  },
  (table) => [
    index("desktop_purchase_invoice_lines_invoice_idx").on(table.purchaseInvoiceId),
    index("desktop_purchase_invoice_lines_receipt_line_idx").on(table.purchaseReceiptLineId),
    check("desktop_purchase_invoice_lines_qty_check", sql`${table.quantity} > 0`),
  ],
);

export const desktopSupplierPayments = sqliteTable(
  "desktop_supplier_payments",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    purchaseInvoiceId: text("purchase_invoice_id")
      .notNull()
      .references(() => desktopPurchaseInvoices.id, { onDelete: "restrict" }),
    supplierId: text("supplier_id")
      .notNull()
      .references(() => businessPartners.id, { onDelete: "restrict" }),
    paymentDate: text("payment_date").notNull(),
    status: text("status").notNull().default("DRAFT"),
    method: text("method").notNull().default("CASH"),
    reference: text("reference"),
    notes: text("notes"),
    invoiceTotal: scaled("invoice_total").notNull().default(0),
    previouslyPaid: scaled("previously_paid").notNull().default(0),
    amount: scaled("amount").notNull(),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    confirmedAt: timestamp("confirmed_at"),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("desktop_supplier_payments_org_number_idx").on(table.organizationId, table.number),
    index("desktop_supplier_payments_invoice_idx").on(table.purchaseInvoiceId),
    check("desktop_supplier_payments_status_check", sql`${table.status} IN ('DRAFT', 'CONFIRMED', 'CANCELLED')`),
    check("desktop_supplier_payments_method_check", sql`${table.method} IN ('CASH', 'BANK', 'CARD', 'WALLET', 'OTHER')`),
    check("desktop_supplier_payments_amount_check", sql`${table.amount} > 0`),
  ],
);

export const desktopPurchaseReturns = sqliteTable(
  "desktop_purchase_returns",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    purchaseInvoiceId: text("purchase_invoice_id")
      .notNull()
      .references(() => desktopPurchaseInvoices.id, { onDelete: "restrict" }),
    purchaseReceiptId: text("purchase_receipt_id")
      .notNull()
      .references(() => desktopPurchaseReceipts.id, { onDelete: "restrict" }),
    supplierId: text("supplier_id")
      .notNull()
      .references(() => businessPartners.id, { onDelete: "restrict" }),
    returnDate: text("return_date").notNull(),
    status: text("status").notNull().default("DRAFT"),
    reason: text("reason"),
    notes: text("notes"),
    subtotal: scaled("subtotal").notNull().default(0),
    discountTotal: scaled("discount_total").notNull().default(0),
    taxTotal: scaled("tax_total").notNull().default(0),
    grandTotal: scaled("grand_total").notNull().default(0),
    stockValue: scaled("stock_value").notNull().default(0),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    confirmedAt: timestamp("confirmed_at"),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("desktop_purchase_returns_org_number_idx").on(table.organizationId, table.number),
    index("desktop_purchase_returns_invoice_idx").on(table.purchaseInvoiceId),
    check("desktop_purchase_returns_status_check", sql`${table.status} IN ('DRAFT', 'CONFIRMED', 'CANCELLED')`),
  ],
);

export const desktopPurchaseReturnLines = sqliteTable(
  "desktop_purchase_return_lines",
  {
    id: id(),
    purchaseReturnId: text("purchase_return_id")
      .notNull()
      .references(() => desktopPurchaseReturns.id, { onDelete: "cascade" }),
    purchaseInvoiceLineId: text("purchase_invoice_line_id")
      .notNull()
      .references(() => desktopPurchaseInvoiceLines.id, { onDelete: "restrict" }),
    purchaseReceiptLineId: text("purchase_receipt_line_id")
      .notNull()
      .references(() => desktopPurchaseReceiptLines.id, { onDelete: "restrict" }),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "restrict" }),
    warehouseId: text("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict" }),
    itemCode: text("item_code").notNull(),
    externalCodes: text("external_codes", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
    invoicedQuantity: scaled("invoiced_quantity").notNull(),
    previouslyReturnedQuantity: scaled("previously_returned_quantity").notNull().default(0),
    returnQuantity: scaled("return_quantity").notNull(),
    availableQuantity: scaled("available_quantity").notNull().default(0),
    unitPrice: scaled("unit_price").notNull().default(0),
    discountAmount: scaled("discount_amount").notNull().default(0),
    taxAmount: scaled("tax_amount").notNull().default(0),
    lineTotal: scaled("line_total").notNull().default(0),
    unitCost: scaled("unit_cost").notNull().default(0),
    stockValue: scaled("stock_value").notNull().default(0),
    createdAt: now(),
  },
  (table) => [
    index("desktop_purchase_return_lines_return_idx").on(table.purchaseReturnId),
    index("desktop_purchase_return_lines_invoice_line_idx").on(table.purchaseInvoiceLineId),
    check("desktop_purchase_return_lines_qty_check", sql`${table.returnQuantity} > 0`),
  ],
);

export const desktopSalesOrders = sqliteTable(
  "desktop_sales_orders",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    customerId: text("customer_id")
      .notNull()
      .references(() => businessPartners.id, { onDelete: "restrict" }),
    orderDate: text("order_date").notNull(),
    status: text("status").notNull().default("DRAFT"),
    notes: text("notes"),
    subtotal: scaled("subtotal").notNull().default(0),
    discountTotal: scaled("discount_total").notNull().default(0),
    taxTotal: scaled("tax_total").notNull().default(0),
    grandTotal: scaled("grand_total").notNull().default(0),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    confirmedAt: timestamp("confirmed_at"),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("desktop_sales_orders_org_number_idx").on(table.organizationId, table.number),
    index("desktop_sales_orders_customer_idx").on(table.customerId),
    check("desktop_sales_orders_status_check", sql`${table.status} IN ('DRAFT', 'CONFIRMED', 'CANCELLED')`),
  ],
);

export const desktopSalesOrderLines = sqliteTable(
  "desktop_sales_order_lines",
  {
    id: id(),
    salesOrderId: text("sales_order_id")
      .notNull()
      .references(() => desktopSalesOrders.id, { onDelete: "cascade" }),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "restrict" }),
    warehouseId: text("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict" }),
    itemCode: text("item_code").notNull(),
    externalCodes: text("external_codes", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
    quantity: scaled("quantity").notNull(),
    availableQuantity: scaled("available_quantity").notNull().default(0),
    lastSalesPrice: scaled("last_sales_price").notNull().default(0),
    unitPrice: scaled("unit_price").notNull().default(0),
    discountAmount: scaled("discount_amount").notNull().default(0),
    taxAmount: scaled("tax_amount").notNull().default(0),
    lineTotal: scaled("line_total").notNull().default(0),
    createdAt: now(),
  },
  (table) => [
    index("desktop_sales_order_lines_order_idx").on(table.salesOrderId),
    check("desktop_sales_order_lines_qty_check", sql`${table.quantity} > 0`),
  ],
);

export const desktopSalesDeliveries = sqliteTable(
  "desktop_sales_deliveries",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    salesOrderId: text("sales_order_id")
      .notNull()
      .references(() => desktopSalesOrders.id, { onDelete: "restrict" }),
    customerId: text("customer_id")
      .notNull()
      .references(() => businessPartners.id, { onDelete: "restrict" }),
    deliveryDate: text("delivery_date").notNull(),
    status: text("status").notNull().default("DRAFT"),
    notes: text("notes"),
    totalQuantity: scaled("total_quantity").notNull().default(0),
    totalValue: scaled("total_value").notNull().default(0),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    confirmedAt: timestamp("confirmed_at"),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("desktop_sales_deliveries_org_number_idx").on(table.organizationId, table.number),
    index("desktop_sales_deliveries_order_idx").on(table.salesOrderId),
    check("desktop_sales_deliveries_status_check", sql`${table.status} IN ('DRAFT', 'CONFIRMED', 'CANCELLED')`),
  ],
);

export const desktopSalesDeliveryLines = sqliteTable(
  "desktop_sales_delivery_lines",
  {
    id: id(),
    salesDeliveryId: text("sales_delivery_id")
      .notNull()
      .references(() => desktopSalesDeliveries.id, { onDelete: "cascade" }),
    salesOrderLineId: text("sales_order_line_id")
      .notNull()
      .references(() => desktopSalesOrderLines.id, { onDelete: "restrict" }),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "restrict" }),
    warehouseId: text("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict" }),
    itemCode: text("item_code").notNull(),
    externalCodes: text("external_codes", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
    orderedQuantity: scaled("ordered_quantity").notNull(),
    previouslyDeliveredQuantity: scaled("previously_delivered_quantity").notNull().default(0),
    deliveredQuantity: scaled("delivered_quantity").notNull(),
    availableQuantity: scaled("available_quantity").notNull().default(0),
    unitCost: scaled("unit_cost").notNull().default(0),
    valueChange: scaled("value_change").notNull().default(0),
    createdAt: now(),
  },
  (table) => [
    index("desktop_sales_delivery_lines_delivery_idx").on(table.salesDeliveryId),
    index("desktop_sales_delivery_lines_order_line_idx").on(table.salesOrderLineId),
    check("desktop_sales_delivery_lines_qty_check", sql`${table.deliveredQuantity} > 0`),
  ],
);

export const desktopSalesInvoices = sqliteTable(
  "desktop_sales_invoices",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    salesDeliveryId: text("sales_delivery_id")
      .notNull()
      .references(() => desktopSalesDeliveries.id, { onDelete: "restrict" }),
    salesOrderId: text("sales_order_id")
      .notNull()
      .references(() => desktopSalesOrders.id, { onDelete: "restrict" }),
    customerId: text("customer_id")
      .notNull()
      .references(() => businessPartners.id, { onDelete: "restrict" }),
    invoiceDate: text("invoice_date").notNull(),
    status: text("status").notNull().default("DRAFT"),
    paymentStatus: text("payment_status").notNull().default("UNPAID"),
    customerInvoiceReference: text("customer_invoice_reference"),
    notes: text("notes"),
    subtotal: scaled("subtotal").notNull().default(0),
    discountTotal: scaled("discount_total").notNull().default(0),
    taxTotal: scaled("tax_total").notNull().default(0),
    grandTotal: scaled("grand_total").notNull().default(0),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    confirmedAt: timestamp("confirmed_at"),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("desktop_sales_invoices_org_number_idx").on(table.organizationId, table.number),
    index("desktop_sales_invoices_delivery_idx").on(table.salesDeliveryId),
    check("desktop_sales_invoices_status_check", sql`${table.status} IN ('DRAFT', 'CONFIRMED', 'CANCELLED')`),
    check("desktop_sales_invoices_payment_status_check", sql`${table.paymentStatus} IN ('UNPAID', 'PARTIAL', 'PAID')`),
  ],
);

export const desktopSalesInvoiceLines = sqliteTable(
  "desktop_sales_invoice_lines",
  {
    id: id(),
    salesInvoiceId: text("sales_invoice_id")
      .notNull()
      .references(() => desktopSalesInvoices.id, { onDelete: "cascade" }),
    salesDeliveryLineId: text("sales_delivery_line_id")
      .notNull()
      .references(() => desktopSalesDeliveryLines.id, { onDelete: "restrict" }),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "restrict" }),
    itemCode: text("item_code").notNull(),
    externalCodes: text("external_codes", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
    quantity: scaled("quantity").notNull(),
    unitPrice: scaled("unit_price").notNull().default(0),
    discountAmount: scaled("discount_amount").notNull().default(0),
    taxAmount: scaled("tax_amount").notNull().default(0),
    lineTotal: scaled("line_total").notNull().default(0),
    createdAt: now(),
  },
  (table) => [
    index("desktop_sales_invoice_lines_invoice_idx").on(table.salesInvoiceId),
    index("desktop_sales_invoice_lines_delivery_line_idx").on(table.salesDeliveryLineId),
    check("desktop_sales_invoice_lines_qty_check", sql`${table.quantity} > 0`),
  ],
);

export const desktopCustomerReceipts = sqliteTable(
  "desktop_customer_receipts",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    salesInvoiceId: text("sales_invoice_id")
      .notNull()
      .references(() => desktopSalesInvoices.id, { onDelete: "restrict" }),
    customerId: text("customer_id")
      .notNull()
      .references(() => businessPartners.id, { onDelete: "restrict" }),
    receiptDate: text("receipt_date").notNull(),
    status: text("status").notNull().default("DRAFT"),
    method: text("method").notNull().default("CASH"),
    reference: text("reference"),
    notes: text("notes"),
    invoiceTotal: scaled("invoice_total").notNull().default(0),
    previouslyReceived: scaled("previously_received").notNull().default(0),
    amount: scaled("amount").notNull(),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    confirmedAt: timestamp("confirmed_at"),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("desktop_customer_receipts_org_number_idx").on(table.organizationId, table.number),
    index("desktop_customer_receipts_invoice_idx").on(table.salesInvoiceId),
    check("desktop_customer_receipts_status_check", sql`${table.status} IN ('DRAFT', 'CONFIRMED', 'CANCELLED')`),
    check("desktop_customer_receipts_method_check", sql`${table.method} IN ('CASH', 'BANK', 'CARD', 'WALLET', 'OTHER')`),
    check("desktop_customer_receipts_amount_check", sql`${table.amount} > 0`),
  ],
);

export const desktopSalesReturns = sqliteTable(
  "desktop_sales_returns",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    salesInvoiceId: text("sales_invoice_id")
      .notNull()
      .references(() => desktopSalesInvoices.id, { onDelete: "restrict" }),
    salesDeliveryId: text("sales_delivery_id")
      .notNull()
      .references(() => desktopSalesDeliveries.id, { onDelete: "restrict" }),
    customerId: text("customer_id")
      .notNull()
      .references(() => businessPartners.id, { onDelete: "restrict" }),
    returnDate: text("return_date").notNull(),
    status: text("status").notNull().default("DRAFT"),
    reason: text("reason"),
    notes: text("notes"),
    subtotal: scaled("subtotal").notNull().default(0),
    discountTotal: scaled("discount_total").notNull().default(0),
    taxTotal: scaled("tax_total").notNull().default(0),
    grandTotal: scaled("grand_total").notNull().default(0),
    stockValue: scaled("stock_value").notNull().default(0),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    confirmedAt: timestamp("confirmed_at"),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("desktop_sales_returns_org_number_idx").on(table.organizationId, table.number),
    index("desktop_sales_returns_invoice_idx").on(table.salesInvoiceId),
    check("desktop_sales_returns_status_check", sql`${table.status} IN ('DRAFT', 'CONFIRMED', 'CANCELLED')`),
  ],
);

export const desktopSalesReturnLines = sqliteTable(
  "desktop_sales_return_lines",
  {
    id: id(),
    salesReturnId: text("sales_return_id")
      .notNull()
      .references(() => desktopSalesReturns.id, { onDelete: "cascade" }),
    salesInvoiceLineId: text("sales_invoice_line_id")
      .notNull()
      .references(() => desktopSalesInvoiceLines.id, { onDelete: "restrict" }),
    salesDeliveryLineId: text("sales_delivery_line_id")
      .notNull()
      .references(() => desktopSalesDeliveryLines.id, { onDelete: "restrict" }),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "restrict" }),
    warehouseId: text("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict" }),
    itemCode: text("item_code").notNull(),
    externalCodes: text("external_codes", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
    invoicedQuantity: scaled("invoiced_quantity").notNull(),
    previouslyReturnedQuantity: scaled("previously_returned_quantity").notNull().default(0),
    returnQuantity: scaled("return_quantity").notNull(),
    unitPrice: scaled("unit_price").notNull().default(0),
    discountAmount: scaled("discount_amount").notNull().default(0),
    taxAmount: scaled("tax_amount").notNull().default(0),
    lineTotal: scaled("line_total").notNull().default(0),
    unitCost: scaled("unit_cost").notNull().default(0),
    stockValue: scaled("stock_value").notNull().default(0),
    createdAt: now(),
  },
  (table) => [
    index("desktop_sales_return_lines_return_idx").on(table.salesReturnId),
    index("desktop_sales_return_lines_invoice_line_idx").on(table.salesInvoiceLineId),
    check("desktop_sales_return_lines_qty_check", sql`${table.returnQuantity} > 0`),
  ],
);

export const desktopStockMovements = sqliteTable(
  "desktop_stock_movements",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "restrict" }),
    warehouseId: text("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict" }),
    direction: text("direction").notNull(),
    quantity: scaled("quantity").notNull(),
    unitCost: scaled("unit_cost").notNull().default(0),
    valueChange: scaled("value_change").notNull().default(0),
    sourceType: text("source_type").notNull(),
    sourceId: text("source_id").notNull(),
    sourceNumber: text("source_number").notNull(),
    sourceLineId: text("source_line_id"),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: now(),
  },
  (table) => [
    index("desktop_stock_movements_item_idx").on(table.organizationId, table.itemId, table.createdAt),
    index("desktop_stock_movements_source_idx").on(table.sourceType, table.sourceId),
    check("desktop_stock_movements_direction_check", sql`${table.direction} IN ('IN', 'OUT')`),
  ],
);

export const desktopStockTransfers = sqliteTable(
  "desktop_stock_transfers",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    transferDate: text("transfer_date").notNull(),
    status: text("status").notNull().default("DRAFT"),
    notes: text("notes"),
    totalQuantity: scaled("total_quantity").notNull().default(0),
    totalValue: scaled("total_value").notNull().default(0),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    confirmedAt: timestamp("confirmed_at"),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("desktop_stock_transfers_org_number_idx").on(table.organizationId, table.number),
    check("desktop_stock_transfers_status_check", sql`${table.status} IN ('DRAFT', 'CONFIRMED', 'CANCELLED')`),
  ],
);

export const desktopStockTransferLines = sqliteTable(
  "desktop_stock_transfer_lines",
  {
    id: id(),
    stockTransferId: text("stock_transfer_id")
      .notNull()
      .references(() => desktopStockTransfers.id, { onDelete: "cascade" }),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "restrict" }),
    fromWarehouseId: text("from_warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict" }),
    toWarehouseId: text("to_warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict" }),
    itemCode: text("item_code").notNull(),
    externalCodes: text("external_codes", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
    quantity: scaled("quantity").notNull(),
    availableQuantity: scaled("available_quantity").notNull().default(0),
    unitCost: scaled("unit_cost").notNull().default(0),
    lineValue: scaled("line_value").notNull().default(0),
    createdAt: now(),
  },
  (table) => [
    index("desktop_stock_transfer_lines_transfer_idx").on(table.stockTransferId),
    index("desktop_stock_transfer_lines_item_idx").on(table.organizationId, table.itemId),
    check("desktop_stock_transfer_lines_qty_check", sql`${table.quantity} > 0`),
    check("desktop_stock_transfer_lines_wh_check", sql`${table.fromWarehouseId} <> ${table.toWarehouseId}`),
  ],
);

export const desktopStockAdjustments = sqliteTable(
  "desktop_stock_adjustments",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    adjustmentDate: text("adjustment_date").notNull(),
    status: text("status").notNull().default("DRAFT"),
    reason: text("reason").notNull(),
    notes: text("notes"),
    totalValue: scaled("total_value").notNull().default(0),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    confirmedAt: timestamp("confirmed_at"),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("desktop_stock_adjustments_org_number_idx").on(table.organizationId, table.number),
    check("desktop_stock_adjustments_status_check", sql`${table.status} IN ('DRAFT', 'CONFIRMED', 'CANCELLED')`),
  ],
);

export const desktopStockAdjustmentLines = sqliteTable(
  "desktop_stock_adjustment_lines",
  {
    id: id(),
    stockAdjustmentId: text("stock_adjustment_id")
      .notNull()
      .references(() => desktopStockAdjustments.id, { onDelete: "cascade" }),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "restrict" }),
    warehouseId: text("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict" }),
    itemCode: text("item_code").notNull(),
    externalCodes: text("external_codes", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
    mode: text("mode").notNull().default("delta"),
    enteredValue: scaled("entered_value").notNull(),
    availableQuantity: scaled("available_quantity").notNull().default(0),
    deltaQuantity: scaled("delta_quantity").notNull().default(0),
    unitCost: scaled("unit_cost").notNull().default(0),
    lineValue: scaled("line_value").notNull().default(0),
    createdAt: now(),
  },
  (table) => [
    index("desktop_stock_adjustment_lines_adjustment_idx").on(table.stockAdjustmentId),
    index("desktop_stock_adjustment_lines_item_idx").on(table.organizationId, table.itemId),
    check("desktop_stock_adjustment_lines_mode_check", sql`${table.mode} IN ('set', 'delta')`),
  ],
);

export const desktopAccounts = sqliteTable(
  "desktop_accounts",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    nameAr: text("name_ar").notNull(),
    type: text("type").notNull(),
    isActive: active(),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("desktop_accounts_org_code_idx").on(table.organizationId, table.code),
    check("desktop_accounts_type_check", sql`${table.type} IN ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE')`),
  ],
);

export const desktopJournalEntries = sqliteTable(
  "desktop_journal_entries",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    entryDate: text("entry_date").notNull(),
    status: text("status").notNull().default("DRAFT"),
    memo: text("memo"),
    sourceType: text("source_type").notNull().default("MANUAL"),
    sourceNumber: text("source_number"),
    totalDebit: scaled("total_debit").notNull().default(0),
    totalCredit: scaled("total_credit").notNull().default(0),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    postedAt: timestamp("posted_at"),
    createdAt: now(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("desktop_journal_entries_org_number_idx").on(table.organizationId, table.number),
    index("desktop_journal_entries_date_idx").on(table.organizationId, table.entryDate),
    check("desktop_journal_entries_status_check", sql`${table.status} IN ('DRAFT', 'POSTED', 'CANCELLED')`),
  ],
);

export const desktopJournalEntryLines = sqliteTable(
  "desktop_journal_entry_lines",
  {
    id: id(),
    journalEntryId: text("journal_entry_id")
      .notNull()
      .references(() => desktopJournalEntries.id, { onDelete: "cascade" }),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    accountId: text("account_id")
      .notNull()
      .references(() => desktopAccounts.id, { onDelete: "restrict" }),
    description: text("description"),
    debit: scaled("debit").notNull().default(0),
    credit: scaled("credit").notNull().default(0),
    createdAt: now(),
  },
  (table) => [
    index("desktop_journal_entry_lines_entry_idx").on(table.journalEntryId),
    index("desktop_journal_entry_lines_account_idx").on(table.organizationId, table.accountId),
    check("desktop_journal_entry_lines_debit_check", sql`${table.debit} >= 0`),
    check("desktop_journal_entry_lines_credit_check", sql`${table.credit} >= 0`),
    check("desktop_journal_entry_lines_side_check", sql`(${table.debit} > 0 AND ${table.credit} = 0) OR (${table.credit} > 0 AND ${table.debit} = 0)`),
  ],
);

export const documentSequences = sqliteTable(
  "document_sequences",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    year: integer("year").notNull(),
    currentValue: integer("current_value").notNull().default(0),
    updatedAt: updatedAt(),
  },
  (table) => [uniqueIndex("document_sequences_unique").on(table.organizationId, table.key, table.year)],
);

export const auditLogs = sqliteTable(
  "audit_logs",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict" }),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    entityNumber: text("entity_number"),
    summary: text("summary"),
    metadata: text("metadata", { mode: "json" }).$type<Record<string, unknown> | null>(),
    createdAt: now(),
  },
  (table) => [
    index("audit_logs_org_idx").on(table.organizationId, table.createdAt),
    index("audit_logs_entity_idx").on(table.entityType, table.entityId),
  ],
);
