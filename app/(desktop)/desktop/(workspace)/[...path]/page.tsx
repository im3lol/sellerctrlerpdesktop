export const dynamic = "force-dynamic";

import Link from "next/link";
import { connection } from "next/server";
import { NAV } from "@/components/app-shell/nav-config";
import { DesktopAccountForm } from "@/components/desktop/erp/desktop-account-form";
import { DesktopCustomerReceiptForm } from "@/components/desktop/erp/desktop-customer-receipt-form";
import { DesktopConfirmButton } from "@/components/desktop/erp/desktop-confirm-button";
import { DesktopItemForm } from "@/components/desktop/erp/desktop-item-form";
import { DesktopJournalEntryForm } from "@/components/desktop/erp/desktop-journal-entry-form";
import { DesktopOrderForm } from "@/components/desktop/erp/desktop-order-form";
import { DesktopPartnerForm } from "@/components/desktop/erp/desktop-partner-form";
import { DesktopPurchaseInvoiceForm } from "@/components/desktop/erp/desktop-purchase-invoice-form";
import { DesktopPurchaseReceiptForm } from "@/components/desktop/erp/desktop-purchase-receipt-form";
import { DesktopPurchaseReturnForm } from "@/components/desktop/erp/desktop-purchase-return-form";
import { DesktopSalesDeliveryForm } from "@/components/desktop/erp/desktop-sales-delivery-form";
import { DesktopSalesInvoiceForm } from "@/components/desktop/erp/desktop-sales-invoice-form";
import { DesktopSalesReturnForm } from "@/components/desktop/erp/desktop-sales-return-form";
import { DesktopStockAdjustmentForm } from "@/components/desktop/erp/desktop-stock-adjustment-form";
import { DesktopStockTransferForm } from "@/components/desktop/erp/desktop-stock-transfer-form";
import { DesktopSupplierPaymentForm } from "@/components/desktop/erp/desktop-supplier-payment-form";
import { DesktopWarehouseForm } from "@/components/desktop/erp/desktop-warehouse-form";
import { Icon } from "@/components/icon";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  getDesktopAccountingOverview,
  getDesktopActiveOrganization,
  getDesktopBalanceSheet,
  getDesktopBusinessPartner,
  getDesktopCustomerReceipt,
  getDesktopCustomerReceiptDraftData,
  getDesktopErpDraftData,
  getDesktopIncomeStatement,
  getDesktopInventoryItem,
  getDesktopJournalDraftData,
  getDesktopJournalEntry,
  getDesktopPurchaseInvoice,
  getDesktopPurchaseInvoiceDraftData,
  getDesktopPurchaseOrder,
  getDesktopPurchaseReceipt,
  getDesktopPurchaseReceiptDraftData,
  getDesktopPurchaseReturn,
  getDesktopPurchaseReturnDraftData,
  getDesktopSalesOrder,
  getDesktopSalesDelivery,
  getDesktopSalesDeliveryDraftData,
  getDesktopSalesInvoice,
  getDesktopSalesInvoiceDraftData,
  getDesktopSalesReturn,
  getDesktopSalesReturnDraftData,
  getDesktopStockAdjustment,
  getDesktopStockTransfer,
  getDesktopSupplierPayment,
  getDesktopSupplierPaymentDraftData,
  getDesktopTrialBalance,
  listDesktopBusinessPartners,
  listDesktopPurchaseInvoices,
  listDesktopPurchaseOrders,
  listDesktopPurchaseReceipts,
  listDesktopPurchaseReturns,
  listDesktopCustomerReceipts,
  listDesktopAccountingLedger,
  listDesktopChartAccounts,
  listDesktopInventoryItems,
  listDesktopJournalEntries,
  listDesktopSalesOrders,
  listDesktopSalesDeliveries,
  listDesktopSalesInvoices,
  listDesktopSalesReturns,
  listDesktopReorderAlerts,
  listDesktopStockBalances,
  listDesktopStockMovements,
  listDesktopStockAdjustments,
  listDesktopStockTransfers,
  listDesktopSupplierPayments,
  listDesktopWarehouses,
} from "@/lib/desktop/erp-data";
import { getDesktopCurrentUser } from "@/lib/desktop/session";
import { fromScaledInteger } from "@/lib/desktop/scaled-number";

const money = (value: number) => Number(fromScaledInteger(value)).toLocaleString("ar-EG-u-nu-latn", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const displayMoney = (value: number) => value.toLocaleString("ar-EG-u-nu-latn", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const displayQty = (value: number) => value.toLocaleString("ar-EG-u-nu-latn", { maximumFractionDigits: 3 });
const displayDateTime = (value: number) => new Date(value).toLocaleString("ar-EG-u-nu-latn", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
const STOCK_SOURCE_LABELS: Record<string, string> = {
  PURCHASE_RECEIPT: "استلام شراء",
  SALES_DELIVERY: "صرف بيع",
  SALES_RETURN: "مرتجع مبيعات",
  PURCHASE_RETURN: "مرتجع مشتريات",
  STOCK_TRANSFER: "تحويل مخزني",
  STOCK_ADJUSTMENT: "تسوية مخزون",
};

async function DesktopAccountingDashboardPage() {
  const organization = await requireDesktopOrg();
  const overview = await getDesktopAccountingOverview(organization.id);
  const cards = [
    { label: "صافي المبيعات", value: overview.netRevenue, icon: "TrendingUp", tone: "text-emerald-600" },
    { label: "صافي المشتريات", value: overview.netPurchases, icon: "ShoppingCart", tone: "text-blue-600" },
    { label: "العملاء المستحق عليهم", value: overview.accountsReceivable, icon: "CircleDollarSign", tone: "text-amber-600" },
    { label: "الموردون المستحق لهم", value: overview.accountsPayable, icon: "CreditCard", tone: "text-destructive" },
    { label: "قيمة المخزون", value: overview.inventoryValue, icon: "Warehouse", tone: "text-primary" },
    { label: "صافي النقد التشغيلي", value: overview.cashNet, icon: "Wallet", tone: overview.cashNet >= 0 ? "text-emerald-600" : "text-destructive" },
  ];
  const links = [
    { label: "فواتير البيع", href: "/desktop/erp/sales/invoices", value: overview.salesInvoicesTotal, note: "إيراد مؤكد قبل المرتجعات" },
    { label: "مرتجعات البيع", href: "/desktop/erp/sales/returns", value: overview.salesReturnsTotal, note: "تخفيض مباشر للمبيعات" },
    { label: "فواتير الشراء", href: "/desktop/erp/purchases/invoices", value: overview.purchaseInvoicesTotal, note: "التزام موردين قبل المرتجعات" },
    { label: "مرتجعات الشراء", href: "/desktop/erp/purchases/returns", value: overview.purchaseReturnsTotal, note: "تخفيض مباشر للمشتريات" },
    { label: "سندات التحصيل", href: "/desktop/erp/sales/receipts", value: overview.customerReceiptsTotal, note: "تحصيل مؤكد من العملاء" },
    { label: "سندات الدفع", href: "/desktop/erp/purchases/payments", value: overview.supplierPaymentsTotal, note: "مدفوعات مؤكدة للموردين" },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="المحاسبة" description="ملخص محاسبي محلي مشتق من المستندات المؤكدة. دفتر القيود الفعلي سيكون المرحلة التالية.">
        <Badge variant="secondary">Operational accounting</Badge>
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <Card key={card.label} className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{card.label}</p>
              <Icon name={card.icon} className={`size-5 ${card.tone}`} />
            </div>
            <p className={`text-2xl font-bold ${card.tone}`}>{displayMoney(card.value)}</p>
          </Card>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((entry) => (
          <Link key={entry.href} href={entry.href} className="rounded-xl border bg-card p-4 transition hover:border-primary/40 hover:bg-accent/40">
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="font-medium">{entry.label}</span>
              <Badge variant="secondary">{displayMoney(entry.value)}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{entry.note}</p>
          </Link>
        ))}
      </div>
      <Card className="overflow-hidden p-0">
        <div className="border-b p-4">
          <h2 className="font-semibold">آخر المستندات المالية</h2>
          <p className="text-sm text-muted-foreground">فواتير، سندات، ومرتجعات من دورات البيع والشراء المحلية</p>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الرقم</TableHead>
              <TableHead className="text-start">النوع</TableHead>
              <TableHead className="text-start">الطرف</TableHead>
              <TableHead className="text-start">التاريخ</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
              <TableHead className="text-start">المبلغ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {overview.documents.map((document) => (
              <TableRow key={`${document.type}-${document.number}`}>
                <TableCell><Link className="font-semibold text-primary" href={document.href}>{document.number}</Link></TableCell>
                <TableCell>{document.type}</TableCell>
                <TableCell>{document.party}</TableCell>
                <TableCell>{document.date}</TableCell>
                <TableCell><Badge variant={document.status.includes("DRAFT") ? "secondary" : "default"}>{document.status}</Badge></TableCell>
                <TableCell>{displayMoney(document.amount)}</TableCell>
              </TableRow>
            ))}
            {!overview.documents.length && <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">لا توجد مستندات مالية بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopJournalEntryNewPage() {
  const organization = await requireDesktopOrg();
  const data = await getDesktopJournalDraftData(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="قيد يومية جديد" description="الحفظ ينشئ مسودة فقط. الترحيل يتم من صفحة القيد بعد المراجعة.">
        <Badge variant="secondary">JV draft</Badge>
      </PageHeader>
      <DesktopJournalEntryForm accounts={data.accounts} />
    </div>
  );
}

async function DesktopJournalEntriesPage() {
  const organization = await requireDesktopOrg();
  const entries = await listDesktopJournalEntries(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="قيود اليومية" description="قيود يدوية محلية بروابط تعتمد على رقم القيد وليس UUID">
        <Button asChild><Link href="/desktop/erp/accounting/journal/new">قيد جديد</Link></Button>
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الرقم</TableHead>
              <TableHead className="text-start">التاريخ</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
              <TableHead className="text-start">المصدر</TableHead>
              <TableHead className="text-start">البيان</TableHead>
              <TableHead className="text-start">المدين</TableHead>
              <TableHead className="text-start">الدائن</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((entry) => (
              <TableRow key={entry.number}>
                <TableCell><Link className="font-semibold text-primary" href={`/desktop/erp/accounting/journal/${entry.number}`}>{entry.number}</Link></TableCell>
                <TableCell>{entry.entryDate}</TableCell>
                <TableCell><Badge variant={entry.status === "DRAFT" ? "secondary" : "default"}>{entry.status}</Badge></TableCell>
                <TableCell>{entry.sourceType}{entry.sourceNumber ? ` / ${entry.sourceNumber}` : ""}</TableCell>
                <TableCell>{entry.memo ?? "-"}</TableCell>
                <TableCell>{displayMoney(entry.totalDebit)}</TableCell>
                <TableCell>{displayMoney(entry.totalCredit)}</TableCell>
              </TableRow>
            ))}
            {!entries.length && <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">لا توجد قيود يومية بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopJournalEntryDetailPage({ number }: { number: string }) {
  const organization = await requireDesktopOrg();
  const entry = await getDesktopJournalEntry(organization.id, number);
  if (!entry) return <Card className="p-8 text-center text-muted-foreground">قيد اليومية غير موجود</Card>;
  return (
    <div className="space-y-6">
      <PageHeader title={entry.number} description={`قيد يومية ${entry.status === "DRAFT" ? "مسودة" : "مرحل"} بتاريخ ${entry.entryDate}`}>
        {entry.status === "DRAFT" && <DesktopConfirmButton type="journalEntry" number={entry.number} />}
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-5"><p className="text-sm text-muted-foreground">الحالة</p><p className="text-2xl font-bold">{entry.status}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">المصدر</p><p className="text-2xl font-bold">{entry.sourceType}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">إجمالي المدين</p><p className="text-2xl font-bold">{displayMoney(entry.totalDebit)}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">إجمالي الدائن</p><p className="text-2xl font-bold">{displayMoney(entry.totalCredit)}</p></Card>
      </div>
      <Card className="p-5">
        <p className="text-sm text-muted-foreground">البيان</p>
        <p className="mt-2 font-medium">{entry.memo ?? "-"}</p>
      </Card>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الحساب</TableHead>
              <TableHead className="text-start">النوع</TableHead>
              <TableHead className="text-start">الوصف</TableHead>
              <TableHead className="text-start">مدين</TableHead>
              <TableHead className="text-start">دائن</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entry.lines.map((line, index) => (
              <TableRow key={`${line.accountCode}-${index}`}>
                <TableCell>{line.accountCode} - {line.accountName}</TableCell>
                <TableCell>{line.accountType}</TableCell>
                <TableCell>{line.description ?? "-"}</TableCell>
                <TableCell>{line.debit ? displayMoney(line.debit) : "-"}</TableCell>
                <TableCell>{line.credit ? displayMoney(line.credit) : "-"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopChartAccountsPage() {
  const organization = await requireDesktopOrg();
  const accounts = await listDesktopChartAccounts(organization.id);
  const grouped = accounts.reduce<Record<string, typeof accounts>>((acc, account) => {
    const list = acc[account.type] ?? [];
    list.push(account);
    acc[account.type] = list;
    return acc;
  }, {});
  const typeLabels: Record<string, string> = {
    ASSET: "الأصول",
    LIABILITY: "الالتزامات",
    EQUITY: "حقوق الملكية",
    REVENUE: "الإيرادات",
    EXPENSE: "المصروفات",
  };
  return (
    <div className="space-y-6">
      <PageHeader title="دليل الحسابات" description="حسابات محلية تستخدم في قيود اليومية ودفتر الأستاذ">
        <Button asChild><Link href="/desktop/erp/accounting/journal/new">قيد جديد</Link></Button>
      </PageHeader>
      <DesktopAccountForm />
      <div className="grid gap-4 md:grid-cols-5">
        {Object.entries(typeLabels).map(([type, label]) => (
          <Card key={type} className="p-5">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="text-2xl font-bold">{grouped[type]?.length ?? 0}</p>
          </Card>
        ))}
      </div>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الكود</TableHead>
              <TableHead className="text-start">اسم الحساب</TableHead>
              <TableHead className="text-start">النوع</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
              <TableHead className="text-start">مدين</TableHead>
              <TableHead className="text-start">دائن</TableHead>
              <TableHead className="text-start">الرصيد</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {accounts.map((account) => (
              <TableRow key={account.id}>
                <TableCell className="font-medium">{account.code}</TableCell>
                <TableCell>{account.nameAr}</TableCell>
                <TableCell>{typeLabels[account.type] ?? account.type}</TableCell>
                <TableCell><Badge variant={account.isActive ? "default" : "secondary"}>{account.isActive ? "نشط" : "موقوف"}</Badge></TableCell>
                <TableCell>{displayMoney(account.totalDebit)}</TableCell>
                <TableCell>{displayMoney(account.totalCredit)}</TableCell>
                <TableCell className={account.balance < 0 ? "text-destructive" : ""}>{displayMoney(account.balance)}</TableCell>
              </TableRow>
            ))}
            {!accounts.length && <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">لا توجد حسابات بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopAccountingLedgerPage() {
  const organization = await requireDesktopOrg();
  const ledger = await listDesktopAccountingLedger(organization.id);
  const totalDebit = ledger.reduce((sum, row) => sum + row.totalDebit, 0);
  const totalCredit = ledger.reduce((sum, row) => sum + row.totalCredit, 0);
  const activeAccounts = ledger.filter((row) => row.totalDebit > 0 || row.totalCredit > 0).length;
  return (
    <div className="space-y-6">
      <PageHeader title="دفتر الأستاذ" description="أرصدة الحسابات من قيود اليومية المرحلة فقط">
        <Button asChild><Link href="/desktop/erp/accounting/journal/new">قيد جديد</Link></Button>
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-5"><p className="text-sm text-muted-foreground">إجمالي المدين</p><p className="text-2xl font-bold">{displayMoney(totalDebit)}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">إجمالي الدائن</p><p className="text-2xl font-bold">{displayMoney(totalCredit)}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">فرق الميزان</p><p className={`text-2xl font-bold ${totalDebit === totalCredit ? "text-emerald-600" : "text-destructive"}`}>{displayMoney(totalDebit - totalCredit)}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">حسابات عليها حركة</p><p className="text-2xl font-bold">{activeAccounts}</p></Card>
      </div>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الكود</TableHead>
              <TableHead className="text-start">الحساب</TableHead>
              <TableHead className="text-start">النوع</TableHead>
              <TableHead className="text-start">طبيعة الرصيد</TableHead>
              <TableHead className="text-start">مدين</TableHead>
              <TableHead className="text-start">دائن</TableHead>
              <TableHead className="text-start">الرصيد</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ledger.map((row) => (
              <TableRow key={row.accountCode}>
                <TableCell className="font-medium">{row.accountCode}</TableCell>
                <TableCell>{row.accountName}</TableCell>
                <TableCell>{row.accountType}</TableCell>
                <TableCell>{row.normalBalance === "DEBIT" ? "مدين" : "دائن"}</TableCell>
                <TableCell>{displayMoney(row.totalDebit)}</TableCell>
                <TableCell>{displayMoney(row.totalCredit)}</TableCell>
                <TableCell className={row.balance < 0 ? "text-destructive" : ""}>{displayMoney(row.balance)}</TableCell>
              </TableRow>
            ))}
            {!ledger.length && <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">لا توجد حسابات بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function requireDesktopOrg() {
  const user = await getDesktopCurrentUser();
  if (!user) throw new Error("Desktop user is required");
  const organization = await getDesktopActiveOrganization(user.id);
  if (!organization) throw new Error("Desktop organization is required");
  return organization;
}

async function DesktopPurchaseOrderNewPage() {
  const organization = await requireDesktopOrg();
  const data = await getDesktopErpDraftData(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="أمر شراء جديد" description="حفظ فقط كمسودة، ثم التأكيد من صفحة المستند. لا يتم إنشاء استلام أو فاتورة أو قيد تلقائي.">
        <Badge variant="secondary">PO draft</Badge>
      </PageHeader>
      <DesktopOrderForm mode="purchase" organizationName={organization.nameAr} partners={data.suppliers} warehouses={data.warehouses} items={data.items} />
    </div>
  );
}

async function DesktopSalesOrderNewPage() {
  const organization = await requireDesktopOrg();
  const data = await getDesktopErpDraftData(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="أمر بيع جديد" description="اختيار المستودع متاح لكل صنف، والحفظ ينشئ مسودة فقط بدون صرف أو فاتورة تلقائية.">
        <Badge variant="secondary">SO draft</Badge>
      </PageHeader>
      <DesktopOrderForm mode="sales" organizationName={organization.nameAr} partners={data.customers} warehouses={data.warehouses} items={data.items} />
    </div>
  );
}

async function DesktopPurchaseReceiptNewPage() {
  const organization = await requireDesktopOrg();
  const orders = await getDesktopPurchaseReceiptDraftData(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="استلام شراء جديد" description="استلام مرتبط بأمر شراء مؤكد. الحفظ مسودة، والتأكيد فقط هو الذي يحدث المخزون.">
        <Badge variant="secondary">PR draft</Badge>
      </PageHeader>
      <DesktopPurchaseReceiptForm orders={orders} />
    </div>
  );
}

async function DesktopPurchaseInvoiceNewPage() {
  const organization = await requireDesktopOrg();
  const receipts = await getDesktopPurchaseInvoiceDraftData(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="فاتورة شراء جديدة" description="فاتورة مرتبطة باستلام شراء مؤكد وغير مفوتر. الحفظ مسودة، والدفع خطوة منفصلة.">
        <Badge variant="secondary">PI draft</Badge>
      </PageHeader>
      <DesktopPurchaseInvoiceForm receipts={receipts} />
    </div>
  );
}

async function DesktopSupplierPaymentNewPage() {
  const organization = await requireDesktopOrg();
  const invoices = await getDesktopSupplierPaymentDraftData(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="سند دفع مورد جديد" description="سند دفع مرتبط بفاتورة شراء مؤكدة وغير مدفوعة. الحفظ مسودة، والتأكيد يحدث حالة الدفع فقط.">
        <Badge variant="secondary">SP draft</Badge>
      </PageHeader>
      <DesktopSupplierPaymentForm invoices={invoices} />
    </div>
  );
}

async function DesktopPurchaseReturnNewPage() {
  const organization = await requireDesktopOrg();
  const invoices = await getDesktopPurchaseReturnDraftData(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="مرتجع مشتريات جديد" description="مرتجع مرتبط بفاتورة شراء مؤكدة. الحفظ مسودة، والتأكيد يخصم المخزون من نفس مستودع الاستلام.">
        <Badge variant="secondary">PRTN draft</Badge>
      </PageHeader>
      <DesktopPurchaseReturnForm invoices={invoices} />
    </div>
  );
}

async function DesktopSalesDeliveryNewPage() {
  const organization = await requireDesktopOrg();
  const orders = await getDesktopSalesDeliveryDraftData(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="أمر صرف جديد" description="صرف مرتبط بأمر بيع مؤكد. الحفظ مسودة، والتأكيد فقط يخصم المخزون.">
        <Badge variant="secondary">DN draft</Badge>
      </PageHeader>
      <DesktopSalesDeliveryForm orders={orders} />
    </div>
  );
}

async function DesktopSalesInvoiceNewPage() {
  const organization = await requireDesktopOrg();
  const deliveries = await getDesktopSalesInvoiceDraftData(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="فاتورة بيع جديدة" description="فاتورة مرتبطة بأمر صرف مؤكد وغير مفوتر. الحفظ مسودة، والتحصيل خطوة مستقلة.">
        <Badge variant="secondary">SI draft</Badge>
      </PageHeader>
      <DesktopSalesInvoiceForm deliveries={deliveries} />
    </div>
  );
}

async function DesktopSalesReturnNewPage() {
  const organization = await requireDesktopOrg();
  const invoices = await getDesktopSalesReturnDraftData(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="مرتجع مبيعات جديد" description="مرتجع مرتبط بفاتورة بيع مؤكدة. الحفظ مسودة، والتأكيد يرجع المخزون لنفس مستودع الصرف.">
        <Badge variant="secondary">SR draft</Badge>
      </PageHeader>
      <DesktopSalesReturnForm invoices={invoices} />
    </div>
  );
}

async function DesktopCustomerReceiptNewPage() {
  const organization = await requireDesktopOrg();
  const invoices = await getDesktopCustomerReceiptDraftData(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="سند تحصيل عميل جديد" description="سند تحصيل مرتبط بفاتورة بيع مؤكدة وغير محصلة. الحفظ مسودة، والتأكيد يحدث حالة التحصيل فقط.">
        <Badge variant="secondary">CR draft</Badge>
      </PageHeader>
      <DesktopCustomerReceiptForm invoices={invoices} />
    </div>
  );
}

async function DesktopStockTransferNewPage() {
  const organization = await requireDesktopOrg();
  const data = await getDesktopErpDraftData(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="تحويل مخزني جديد" description="تحويل بين المستودعات. الحفظ مسودة، والتأكيد فقط هو الذي ينشئ حركة مخزون وارد ومنصرف.">
        <Badge variant="secondary">TR draft</Badge>
      </PageHeader>
      <DesktopStockTransferForm organizationName={organization.nameAr} warehouses={data.warehouses} items={data.items} />
    </div>
  );
}

async function DesktopStockAdjustmentNewPage() {
  const organization = await requireDesktopOrg();
  const data = await getDesktopErpDraftData(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="تسوية مخزون جديدة" description="جرد أو تصحيح رصيد. الحفظ مسودة، والتأكيد فقط هو الذي يحدث الرصيد ودفتر المخزون.">
        <Badge variant="secondary">AJ draft</Badge>
      </PageHeader>
      <DesktopStockAdjustmentForm organizationName={organization.nameAr} warehouses={data.warehouses} items={data.items} />
    </div>
  );
}

async function DesktopPurchaseOrdersPage() {
  const organization = await requireDesktopOrg();
  const orders = await listDesktopPurchaseOrders(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="أوامر الشراء" description="مستندات الشراء المحلية داخل Desktop">
        <Button asChild><Link href="/desktop/erp/purchases/orders/new">أمر شراء جديد</Link></Button>
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الرقم</TableHead>
              <TableHead className="text-start">المورد</TableHead>
              <TableHead className="text-start">التاريخ</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
              <TableHead className="text-start">الإجمالي</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.number}>
                <TableCell><Link className="font-semibold text-primary" href={`/desktop/erp/purchases/orders/${order.number}`}>{order.number}</Link></TableCell>
                <TableCell>{order.supplierName}</TableCell>
                <TableCell>{order.orderDate}</TableCell>
                <TableCell><Badge variant={order.status === "DRAFT" ? "secondary" : "default"}>{order.status}</Badge></TableCell>
                <TableCell>{money(order.grandTotal)}</TableCell>
              </TableRow>
            ))}
            {!orders.length && <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">لا توجد أوامر شراء بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopPurchaseReceiptsPage() {
  const organization = await requireDesktopOrg();
  const receipts = await listDesktopPurchaseReceipts(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="إذون الاستلام" description="استلامات الشراء المحلية المرتبطة بأوامر الشراء">
        <Button asChild><Link href="/desktop/erp/purchases/receipts/new">استلام شراء جديد</Link></Button>
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الرقم</TableHead>
              <TableHead className="text-start">أمر الشراء</TableHead>
              <TableHead className="text-start">المورد</TableHead>
              <TableHead className="text-start">التاريخ</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
              <TableHead className="text-start">الكمية</TableHead>
              <TableHead className="text-start">القيمة</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {receipts.map((receipt) => (
              <TableRow key={receipt.number}>
                <TableCell><Link className="font-semibold text-primary" href={`/desktop/erp/purchases/receipts/${receipt.number}`}>{receipt.number}</Link></TableCell>
                <TableCell>{receipt.orderNumber}</TableCell>
                <TableCell>{receipt.supplierName}</TableCell>
                <TableCell>{receipt.receiptDate}</TableCell>
                <TableCell><Badge variant={receipt.status === "DRAFT" ? "secondary" : "default"}>{receipt.status}</Badge></TableCell>
                <TableCell>{Number(fromScaledInteger(receipt.totalQuantity)).toLocaleString("ar-EG-u-nu-latn", { maximumFractionDigits: 3 })}</TableCell>
                <TableCell>{money(receipt.totalValue)}</TableCell>
              </TableRow>
            ))}
            {!receipts.length && <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">لا توجد استلامات شراء بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopPurchaseInvoicesPage() {
  const organization = await requireDesktopOrg();
  const invoices = await listDesktopPurchaseInvoices(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="فواتير الشراء" description="فواتير الشراء المحلية المرتبطة باستلامات مؤكدة">
        <Button asChild><Link href="/desktop/erp/purchases/invoices/new">فاتورة شراء جديدة</Link></Button>
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الرقم</TableHead>
              <TableHead className="text-start">الاستلام</TableHead>
              <TableHead className="text-start">أمر الشراء</TableHead>
              <TableHead className="text-start">المورد</TableHead>
              <TableHead className="text-start">التاريخ</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
              <TableHead className="text-start">الدفع</TableHead>
              <TableHead className="text-start">الإجمالي</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.map((invoice) => (
              <TableRow key={invoice.number}>
                <TableCell><Link className="font-semibold text-primary" href={`/desktop/erp/purchases/invoices/${invoice.number}`}>{invoice.number}</Link></TableCell>
                <TableCell>{invoice.receiptNumber}</TableCell>
                <TableCell>{invoice.orderNumber}</TableCell>
                <TableCell>{invoice.supplierName}</TableCell>
                <TableCell>{invoice.invoiceDate}</TableCell>
                <TableCell><Badge variant={invoice.status === "DRAFT" ? "secondary" : "default"}>{invoice.status}</Badge></TableCell>
                <TableCell><Badge variant="secondary">{invoice.paymentStatus}</Badge></TableCell>
                <TableCell>{money(invoice.grandTotal)}</TableCell>
              </TableRow>
            ))}
            {!invoices.length && <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">لا توجد فواتير شراء بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopSupplierPaymentsPage() {
  const organization = await requireDesktopOrg();
  const payments = await listDesktopSupplierPayments(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="سندات الصرف" description="سندات دفع الموردين المحلية المرتبطة بفواتير الشراء">
        <Button asChild><Link href="/desktop/erp/purchases/payments/new">سند دفع جديد</Link></Button>
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الرقم</TableHead>
              <TableHead className="text-start">الفاتورة</TableHead>
              <TableHead className="text-start">المورد</TableHead>
              <TableHead className="text-start">التاريخ</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
              <TableHead className="text-start">الطريقة</TableHead>
              <TableHead className="text-start">المبلغ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.map((payment) => (
              <TableRow key={payment.number}>
                <TableCell><Link className="font-semibold text-primary" href={`/desktop/erp/purchases/payments/${payment.number}`}>{payment.number}</Link></TableCell>
                <TableCell>{payment.invoiceNumber}</TableCell>
                <TableCell>{payment.supplierName}</TableCell>
                <TableCell>{payment.paymentDate}</TableCell>
                <TableCell><Badge variant={payment.status === "DRAFT" ? "secondary" : "default"}>{payment.status}</Badge></TableCell>
                <TableCell>{payment.method}</TableCell>
                <TableCell>{money(payment.amount)}</TableCell>
              </TableRow>
            ))}
            {!payments.length && <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">لا توجد سندات دفع بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopPurchaseReturnsPage() {
  const organization = await requireDesktopOrg();
  const returns = await listDesktopPurchaseReturns(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="مرتجعات المشتريات" description="مرتجعات مشتريات محلية مرتبطة بفواتير الشراء وحركات المخزون">
        <Button asChild><Link href="/desktop/erp/purchases/returns/new">مرتجع مشتريات جديد</Link></Button>
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الرقم</TableHead>
              <TableHead className="text-start">الفاتورة</TableHead>
              <TableHead className="text-start">الاستلام</TableHead>
              <TableHead className="text-start">المورد</TableHead>
              <TableHead className="text-start">التاريخ</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
              <TableHead className="text-start">الإجمالي</TableHead>
              <TableHead className="text-start">قيمة المخزون</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {returns.map((purchaseReturn) => (
              <TableRow key={purchaseReturn.number}>
                <TableCell><Link className="font-semibold text-primary" href={`/desktop/erp/purchases/returns/${purchaseReturn.number}`}>{purchaseReturn.number}</Link></TableCell>
                <TableCell>{purchaseReturn.invoiceNumber}</TableCell>
                <TableCell>{purchaseReturn.receiptNumber}</TableCell>
                <TableCell>{purchaseReturn.supplierName}</TableCell>
                <TableCell>{purchaseReturn.returnDate}</TableCell>
                <TableCell><Badge variant={purchaseReturn.status === "DRAFT" ? "secondary" : "default"}>{purchaseReturn.status}</Badge></TableCell>
                <TableCell>{money(purchaseReturn.grandTotal)}</TableCell>
                <TableCell>{money(purchaseReturn.stockValue)}</TableCell>
              </TableRow>
            ))}
            {!returns.length && <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">لا توجد مرتجعات مشتريات بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopPurchasesDashboardPage() {
  const organization = await requireDesktopOrg();
  const [orders, receipts, invoices, payments, returns] = await Promise.all([
    listDesktopPurchaseOrders(organization.id),
    listDesktopPurchaseReceipts(organization.id),
    listDesktopPurchaseInvoices(organization.id),
    listDesktopSupplierPayments(organization.id),
    listDesktopPurchaseReturns(organization.id),
  ]);
  const confirmedOrders = orders.filter((row) => row.status === "CONFIRMED").length;
  const draftOrders = orders.filter((row) => row.status === "DRAFT").length;
  const unpaidInvoices = invoices.filter((row) => row.paymentStatus !== "PAID").length;
  const purchaseValue = invoices.reduce((sum, row) => sum + Number(fromScaledInteger(row.grandTotal)), 0);
  const returnValue = returns.reduce((sum, row) => sum + row.grandTotal, 0);
  const cards = [
    { label: "أوامر الشراء", href: "/desktop/erp/purchases/orders", icon: "ClipboardList", value: orders.length, note: `${draftOrders} مسودة / ${confirmedOrders} مؤكد` },
    { label: "إذون الاستلام", href: "/desktop/erp/purchases/receipts", icon: "PackageCheck", value: receipts.length, note: "تأكيدها يحدث المخزون" },
    { label: "فواتير الشراء", href: "/desktop/erp/purchases/invoices", icon: "ReceiptText", value: invoices.length, note: `${unpaidInvoices} غير مدفوع` },
    { label: "سندات الصرف", href: "/desktop/erp/purchases/payments", icon: "CreditCard", value: payments.length, note: "تحديث حالة الدفع فقط" },
    { label: "مرتجعات المشتريات", href: "/desktop/erp/purchases/returns", icon: "RotateCcw", value: returns.length, note: "خصم من نفس مستودع الاستلام" },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="المشتريات" description="نظرة محلية على دورة الشراء: أمر شراء، استلام، فاتورة، سند دفع، ومرتجع">
        <Button asChild><Link href="/desktop/erp/purchases/orders/new">أمر شراء جديد</Link></Button>
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-5"><p className="text-sm text-muted-foreground">قيمة فواتير الشراء</p><p className="text-2xl font-bold">{displayMoney(purchaseValue)}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">قيمة المرتجعات</p><p className="text-2xl font-bold text-destructive">{displayMoney(returnValue)}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">فواتير غير مدفوعة</p><p className="text-2xl font-bold text-amber-600">{unpaidInvoices}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">مسودات أوامر الشراء</p><p className="text-2xl font-bold">{draftOrders}</p></Card>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((entry) => (
          <Link key={entry.href} href={entry.href} className="rounded-xl border bg-card p-4 transition hover:border-primary/40 hover:bg-accent/40">
            <div className="mb-3 flex items-center justify-between">
              <span className="flex items-center gap-3 font-medium"><Icon name={entry.icon} className="size-5 text-primary" />{entry.label}</span>
              <Badge variant="secondary">{entry.value}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{entry.note}</p>
          </Link>
        ))}
      </div>
      <Card className="overflow-hidden p-0">
        <div className="border-b p-4">
          <h2 className="font-semibold">آخر أوامر الشراء</h2>
          <p className="text-sm text-muted-foreground">أحدث خمس مسودات أو أوامر مؤكدة</p>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الرقم</TableHead>
              <TableHead className="text-start">المورد</TableHead>
              <TableHead className="text-start">التاريخ</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
              <TableHead className="text-start">الإجمالي</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.slice(0, 5).map((order) => (
              <TableRow key={order.number}>
                <TableCell><Link className="font-semibold text-primary" href={`/desktop/erp/purchases/orders/${order.number}`}>{order.number}</Link></TableCell>
                <TableCell>{order.supplierName}</TableCell>
                <TableCell>{order.orderDate}</TableCell>
                <TableCell><Badge variant={order.status === "DRAFT" ? "secondary" : "default"}>{order.status}</Badge></TableCell>
                <TableCell>{money(order.grandTotal)}</TableCell>
              </TableRow>
            ))}
            {!orders.length && <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">لا توجد أوامر شراء بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopSalesDashboardPage() {
  const organization = await requireDesktopOrg();
  const [orders, deliveries, invoices, receipts, returns] = await Promise.all([
    listDesktopSalesOrders(organization.id),
    listDesktopSalesDeliveries(organization.id),
    listDesktopSalesInvoices(organization.id),
    listDesktopCustomerReceipts(organization.id),
    listDesktopSalesReturns(organization.id),
  ]);
  const confirmedOrders = orders.filter((row) => row.status === "CONFIRMED").length;
  const draftOrders = orders.filter((row) => row.status === "DRAFT").length;
  const unpaidInvoices = invoices.filter((row) => row.paymentStatus !== "PAID").length;
  const salesValue = invoices.reduce((sum, row) => sum + Number(fromScaledInteger(row.grandTotal)), 0);
  const returnValue = returns.reduce((sum, row) => sum + row.grandTotal, 0);
  const cards = [
    { label: "أوامر البيع", href: "/desktop/erp/sales/orders", icon: "ShoppingCart", value: orders.length, note: `${draftOrders} مسودة / ${confirmedOrders} مؤكد` },
    { label: "أوامر الصرف", href: "/desktop/erp/sales/deliveries", icon: "Truck", value: deliveries.length, note: "تأكيدها يخصم المخزون" },
    { label: "فواتير البيع", href: "/desktop/erp/sales/invoices", icon: "FileText", value: invoices.length, note: `${unpaidInvoices} غير محصل` },
    { label: "سندات التحصيل", href: "/desktop/erp/sales/receipts", icon: "CreditCard", value: receipts.length, note: "تحديث حالة التحصيل فقط" },
    { label: "مرتجعات المبيعات", href: "/desktop/erp/sales/returns", icon: "RotateCcw", value: returns.length, note: "إرجاع لنفس مستودع الصرف" },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="المبيعات" description="نظرة محلية على دورة البيع: أمر بيع، صرف، فاتورة، تحصيل، ومرتجع">
        <Button asChild><Link href="/desktop/erp/sales/orders/new">أمر بيع جديد</Link></Button>
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-5"><p className="text-sm text-muted-foreground">قيمة فواتير البيع</p><p className="text-2xl font-bold">{displayMoney(salesValue)}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">قيمة المرتجعات</p><p className="text-2xl font-bold text-destructive">{displayMoney(returnValue)}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">فواتير غير محصلة</p><p className="text-2xl font-bold text-amber-600">{unpaidInvoices}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">مسودات أوامر البيع</p><p className="text-2xl font-bold">{draftOrders}</p></Card>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((entry) => (
          <Link key={entry.href} href={entry.href} className="rounded-xl border bg-card p-4 transition hover:border-primary/40 hover:bg-accent/40">
            <div className="mb-3 flex items-center justify-between">
              <span className="flex items-center gap-3 font-medium"><Icon name={entry.icon} className="size-5 text-primary" />{entry.label}</span>
              <Badge variant="secondary">{entry.value}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{entry.note}</p>
          </Link>
        ))}
      </div>
      <Card className="overflow-hidden p-0">
        <div className="border-b p-4">
          <h2 className="font-semibold">آخر أوامر البيع</h2>
          <p className="text-sm text-muted-foreground">أحدث خمس مسودات أو أوامر مؤكدة</p>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الرقم</TableHead>
              <TableHead className="text-start">العميل</TableHead>
              <TableHead className="text-start">التاريخ</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
              <TableHead className="text-start">الإجمالي</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.slice(0, 5).map((order) => (
              <TableRow key={order.number}>
                <TableCell><Link className="font-semibold text-primary" href={`/desktop/erp/sales/orders/${order.number}`}>{order.number}</Link></TableCell>
                <TableCell>{order.customerName}</TableCell>
                <TableCell>{order.orderDate}</TableCell>
                <TableCell><Badge variant={order.status === "DRAFT" ? "secondary" : "default"}>{order.status}</Badge></TableCell>
                <TableCell>{money(order.grandTotal)}</TableCell>
              </TableRow>
            ))}
            {!orders.length && <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">لا توجد أوامر بيع بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopSalesOrdersPage() {
  const organization = await requireDesktopOrg();
  const orders = await listDesktopSalesOrders(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="أوامر البيع" description="مستندات البيع المحلية داخل Desktop">
        <Button asChild><Link href="/desktop/erp/sales/orders/new">أمر بيع جديد</Link></Button>
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الرقم</TableHead>
              <TableHead className="text-start">العميل</TableHead>
              <TableHead className="text-start">التاريخ</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
              <TableHead className="text-start">الإجمالي</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.number}>
                <TableCell><Link className="font-semibold text-primary" href={`/desktop/erp/sales/orders/${order.number}`}>{order.number}</Link></TableCell>
                <TableCell>{order.customerName}</TableCell>
                <TableCell>{order.orderDate}</TableCell>
                <TableCell><Badge variant={order.status === "DRAFT" ? "secondary" : "default"}>{order.status}</Badge></TableCell>
                <TableCell>{money(order.grandTotal)}</TableCell>
              </TableRow>
            ))}
            {!orders.length && <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">لا توجد أوامر بيع بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopSalesDeliveriesPage() {
  const organization = await requireDesktopOrg();
  const deliveries = await listDesktopSalesDeliveries(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="أوامر الصرف" description="أوامر صرف المبيعات المحلية المرتبطة بأوامر البيع">
        <Button asChild><Link href="/desktop/erp/sales/deliveries/new">أمر صرف جديد</Link></Button>
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الرقم</TableHead>
              <TableHead className="text-start">أمر البيع</TableHead>
              <TableHead className="text-start">العميل</TableHead>
              <TableHead className="text-start">التاريخ</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
              <TableHead className="text-start">الكمية</TableHead>
              <TableHead className="text-start">قيمة الحركة</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {deliveries.map((delivery) => (
              <TableRow key={delivery.number}>
                <TableCell><Link className="font-semibold text-primary" href={`/desktop/erp/sales/deliveries/${delivery.number}`}>{delivery.number}</Link></TableCell>
                <TableCell>{delivery.orderNumber}</TableCell>
                <TableCell>{delivery.customerName}</TableCell>
                <TableCell>{delivery.deliveryDate}</TableCell>
                <TableCell><Badge variant={delivery.status === "DRAFT" ? "secondary" : "default"}>{delivery.status}</Badge></TableCell>
                <TableCell>{Number(fromScaledInteger(delivery.totalQuantity)).toLocaleString("ar-EG-u-nu-latn", { maximumFractionDigits: 3 })}</TableCell>
                <TableCell>{money(delivery.totalValue)}</TableCell>
              </TableRow>
            ))}
            {!deliveries.length && <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">لا توجد أوامر صرف بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopSalesInvoicesPage() {
  const organization = await requireDesktopOrg();
  const invoices = await listDesktopSalesInvoices(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="فواتير البيع" description="فواتير البيع المحلية المرتبطة بأوامر الصرف">
        <Button asChild><Link href="/desktop/erp/sales/invoices/new">فاتورة بيع جديدة</Link></Button>
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الرقم</TableHead>
              <TableHead className="text-start">أمر الصرف</TableHead>
              <TableHead className="text-start">أمر البيع</TableHead>
              <TableHead className="text-start">العميل</TableHead>
              <TableHead className="text-start">التاريخ</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
              <TableHead className="text-start">التحصيل</TableHead>
              <TableHead className="text-start">الإجمالي</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.map((invoice) => (
              <TableRow key={invoice.number}>
                <TableCell><Link className="font-semibold text-primary" href={`/desktop/erp/sales/invoices/${invoice.number}`}>{invoice.number}</Link></TableCell>
                <TableCell>{invoice.deliveryNumber}</TableCell>
                <TableCell>{invoice.orderNumber}</TableCell>
                <TableCell>{invoice.customerName}</TableCell>
                <TableCell>{invoice.invoiceDate}</TableCell>
                <TableCell><Badge variant={invoice.status === "DRAFT" ? "secondary" : "default"}>{invoice.status}</Badge></TableCell>
                <TableCell><Badge variant="secondary">{invoice.paymentStatus}</Badge></TableCell>
                <TableCell>{money(invoice.grandTotal)}</TableCell>
              </TableRow>
            ))}
            {!invoices.length && <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">لا توجد فواتير بيع بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopCustomerReceiptsPage() {
  const organization = await requireDesktopOrg();
  const receipts = await listDesktopCustomerReceipts(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="سندات التحصيل" description="سندات تحصيل العملاء المحلية المرتبطة بفواتير البيع">
        <Button asChild><Link href="/desktop/erp/sales/receipts/new">سند تحصيل جديد</Link></Button>
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الرقم</TableHead>
              <TableHead className="text-start">الفاتورة</TableHead>
              <TableHead className="text-start">العميل</TableHead>
              <TableHead className="text-start">التاريخ</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
              <TableHead className="text-start">الطريقة</TableHead>
              <TableHead className="text-start">المبلغ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {receipts.map((receipt) => (
              <TableRow key={receipt.number}>
                <TableCell><Link className="font-semibold text-primary" href={`/desktop/erp/sales/receipts/${receipt.number}`}>{receipt.number}</Link></TableCell>
                <TableCell>{receipt.invoiceNumber}</TableCell>
                <TableCell>{receipt.customerName}</TableCell>
                <TableCell>{receipt.receiptDate}</TableCell>
                <TableCell><Badge variant={receipt.status === "DRAFT" ? "secondary" : "default"}>{receipt.status}</Badge></TableCell>
                <TableCell>{receipt.method}</TableCell>
                <TableCell>{money(receipt.amount)}</TableCell>
              </TableRow>
            ))}
            {!receipts.length && <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">لا توجد سندات تحصيل بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopSalesReturnsPage() {
  const organization = await requireDesktopOrg();
  const returns = await listDesktopSalesReturns(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="مرتجعات المبيعات" description="مرتجعات مبيعات محلية مرتبطة بفواتير البيع وحركات المخزون">
        <Button asChild><Link href="/desktop/erp/sales/returns/new">مرتجع مبيعات جديد</Link></Button>
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الرقم</TableHead>
              <TableHead className="text-start">الفاتورة</TableHead>
              <TableHead className="text-start">أمر الصرف</TableHead>
              <TableHead className="text-start">العميل</TableHead>
              <TableHead className="text-start">التاريخ</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
              <TableHead className="text-start">الإجمالي</TableHead>
              <TableHead className="text-start">قيمة المخزون</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {returns.map((salesReturn) => (
              <TableRow key={salesReturn.number}>
                <TableCell><Link className="font-semibold text-primary" href={`/desktop/erp/sales/returns/${salesReturn.number}`}>{salesReturn.number}</Link></TableCell>
                <TableCell>{salesReturn.invoiceNumber}</TableCell>
                <TableCell>{salesReturn.deliveryNumber}</TableCell>
                <TableCell>{salesReturn.customerName}</TableCell>
                <TableCell>{salesReturn.returnDate}</TableCell>
                <TableCell><Badge variant={salesReturn.status === "DRAFT" ? "secondary" : "default"}>{salesReturn.status}</Badge></TableCell>
                <TableCell>{money(salesReturn.grandTotal)}</TableCell>
                <TableCell>{money(salesReturn.stockValue)}</TableCell>
              </TableRow>
            ))}
            {!returns.length && <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">لا توجد مرتجعات مبيعات بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopInventoryDashboardPage() {
  const organization = await requireDesktopOrg();
  const [items, balances, movements, alerts, transfers, adjustments] = await Promise.all([
    listDesktopInventoryItems(organization.id),
    listDesktopStockBalances(organization.id),
    listDesktopStockMovements(organization.id),
    listDesktopReorderAlerts(organization.id),
    listDesktopStockTransfers(organization.id),
    listDesktopStockAdjustments(organization.id),
  ]);
  const totalQuantity = balances.reduce((sum, row) => sum + row.quantity, 0);
  const totalValue = balances.reduce((sum, row) => sum + row.value, 0);
  const lowCount = balances.filter((row) => row.status === "LOW").length;
  const outCount = balances.filter((row) => row.status === "OUT").length;
  const draftTransfers = transfers.filter((row) => row.status === "DRAFT").length;
  const draftAdjustments = adjustments.filter((row) => row.status === "DRAFT").length;
  const quickLinks = [
    { label: "الأصناف", href: "/desktop/erp/inventory/items", icon: "Package", value: items.length },
    { label: "أرصدة المخزون", href: "/desktop/erp/inventory/stock", icon: "Boxes", value: balances.length },
    { label: "دفتر الحركة", href: "/desktop/erp/inventory/ledger", icon: "ScrollText", value: movements.length },
    { label: "تسويات المخزون", href: "/desktop/erp/inventory/adjustments", icon: "ClipboardCheck", value: adjustments.length },
    { label: "التحويلات", href: "/desktop/erp/inventory/transfers", icon: "ArrowLeftRight", value: transfers.length },
    { label: "إعادة الطلب", href: "/desktop/erp/inventory/reorder", icon: "TriangleAlert", value: alerts.length },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="المخزون" description="نظرة محلية على الأصناف والأرصدة والحركات والتنبيهات داخل تطبيق Desktop">
        <Badge variant="secondary">Inventory dashboard</Badge>
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-5"><p className="text-sm text-muted-foreground">إجمالي الكمية</p><p className="text-2xl font-bold">{displayQty(totalQuantity)}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">قيمة المخزون</p><p className="text-2xl font-bold">{displayMoney(totalValue)}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">منخفض / نافد</p><p className="text-2xl font-bold text-amber-600">{lowCount} / <span className="text-destructive">{outCount}</span></p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">مسودات معلقة</p><p className="text-2xl font-bold">{draftTransfers + draftAdjustments}</p></Card>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {quickLinks.map((entry) => (
          <Link key={entry.href} href={entry.href} className="flex items-center justify-between rounded-xl border bg-card p-4 transition hover:border-primary/40 hover:bg-accent/40">
            <span className="flex items-center gap-3 font-medium">
              <Icon name={entry.icon} className="size-5 text-primary" />
              {entry.label}
            </span>
            <Badge variant="secondary">{entry.value}</Badge>
          </Link>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden p-0">
          <div className="border-b p-4">
            <h2 className="font-semibold">أحدث حركات المخزون</h2>
            <p className="text-sm text-muted-foreground">آخر خمس حركات وارد/منصرف محلية</p>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-start">الصنف</TableHead>
                <TableHead className="text-start">الحركة</TableHead>
                <TableHead className="text-start">الكمية</TableHead>
                <TableHead className="text-start">المصدر</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movements.slice(0, 5).map((row, index) => (
                <TableRow key={`${row.sourceNumber}-${index}`}>
                  <TableCell>{row.itemName}</TableCell>
                  <TableCell><Badge variant={row.direction === "OUT" ? "destructive" : "default"}>{row.direction === "OUT" ? "منصرف" : "وارد"}</Badge></TableCell>
                  <TableCell>{displayQty(row.quantity)}</TableCell>
                  <TableCell>{STOCK_SOURCE_LABELS[row.sourceType] ?? row.sourceType} <span className="font-mono text-xs">{row.sourceNumber}</span></TableCell>
                </TableRow>
              ))}
              {!movements.length && <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">لا توجد حركات بعد</TableCell></TableRow>}
            </TableBody>
          </Table>
        </Card>
        <Card className="overflow-hidden p-0">
          <div className="border-b p-4">
            <h2 className="font-semibold">أعلى تنبيهات إعادة الطلب</h2>
            <p className="text-sm text-muted-foreground">الأصناف الأكثر احتياجا للطلب</p>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-start">الصنف</TableHead>
                <TableHead className="text-start">المتاح</TableHead>
                <TableHead className="text-start">حد الطلب</TableHead>
                <TableHead className="text-start">المقترح</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {alerts.slice(0, 5).map((row) => (
                <TableRow key={row.itemCode}>
                  <TableCell>{row.itemName}</TableCell>
                  <TableCell>{displayQty(row.onHand)}</TableCell>
                  <TableCell>{displayQty(row.minStock)}</TableCell>
                  <TableCell className="font-semibold">{displayQty(row.suggestedQuantity)}</TableCell>
                </TableRow>
              ))}
              {!alerts.length && <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">لا توجد تنبيهات إعادة طلب</TableCell></TableRow>}
            </TableBody>
          </Table>
        </Card>
      </div>
    </div>
  );
}

async function DesktopInventoryStockPage() {
  const organization = await requireDesktopOrg();
  const balances = await listDesktopStockBalances(organization.id);
  const totals = balances.reduce(
    (acc, row) => ({
      quantity: acc.quantity + row.quantity,
      value: acc.value + row.value,
      low: acc.low + (row.status === "LOW" ? 1 : 0),
      out: acc.out + (row.status === "OUT" ? 1 : 0),
    }),
    { quantity: 0, value: 0, low: 0, out: 0 },
  );
  return (
    <div className="space-y-6">
      <PageHeader title="أرصدة المخزون" description="الأرصدة المحلية الحالية لكل صنف ومستودع من قاعدة بيانات الديسكتوب">
        <Badge variant="secondary">SQLite local</Badge>
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-5"><p className="text-sm text-muted-foreground">إجمالي الكمية</p><p className="text-2xl font-bold">{displayQty(totals.quantity)}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">قيمة المخزون</p><p className="text-2xl font-bold">{displayMoney(totals.value)}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">مخزون منخفض</p><p className="text-2xl font-bold text-amber-600">{totals.low}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">مخزون نافد</p><p className="text-2xl font-bold text-destructive">{totals.out}</p></Card>
      </div>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الكود</TableHead>
              <TableHead className="text-start">الصنف</TableHead>
              <TableHead className="text-start">المستودع</TableHead>
              <TableHead className="text-start">الكمية</TableHead>
              <TableHead className="text-start">متوسط التكلفة</TableHead>
              <TableHead className="text-start">القيمة</TableHead>
              <TableHead className="text-start">الحد الأدنى</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {balances.map((row) => (
              <TableRow key={`${row.itemCode}-${row.warehouseName}`}>
                <TableCell className="font-mono text-xs">{row.itemCode}</TableCell>
                <TableCell>{row.itemName}</TableCell>
                <TableCell>{row.warehouseName}</TableCell>
                <TableCell>{displayQty(row.quantity)}</TableCell>
                <TableCell>{displayMoney(row.avgCost)}</TableCell>
                <TableCell className="font-semibold">{displayMoney(row.value)}</TableCell>
                <TableCell>{displayQty(row.minStock)}</TableCell>
                <TableCell>
                  {row.status === "OUT" ? <Badge variant="destructive">نافد</Badge> : row.status === "LOW" ? <Badge variant="secondary">منخفض</Badge> : <Badge>متوفر</Badge>}
                </TableCell>
              </TableRow>
            ))}
            {!balances.length && <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">لا توجد أرصدة مخزون بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopInventoryLedgerPage() {
  const organization = await requireDesktopOrg();
  const movements = await listDesktopStockMovements(organization.id);
  const totals = movements.reduce(
    (acc, row) => ({
      inQty: acc.inQty + (row.direction === "IN" ? row.quantity : 0),
      outQty: acc.outQty + (row.direction === "OUT" ? row.quantity : 0),
      value: acc.value + row.valueChange,
    }),
    { inQty: 0, outQty: 0, value: 0 },
  );
  return (
    <div className="space-y-6">
      <PageHeader title="دفتر حركة المخزون" description="آخر 200 حركة مخزون محلية من الاستلام والصرف والمرتجعات">
        <Badge variant="secondary">Stock ledger</Badge>
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-5"><p className="text-sm text-muted-foreground">إجمالي الوارد</p><p className="text-2xl font-bold">{displayQty(totals.inQty)}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">إجمالي المنصرف</p><p className="text-2xl font-bold">{displayQty(totals.outQty)}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">صافي القيمة</p><p className="text-2xl font-bold">{displayMoney(totals.value)}</p></Card>
      </div>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">التاريخ</TableHead>
              <TableHead className="text-start">الصنف</TableHead>
              <TableHead className="text-start">المستودع</TableHead>
              <TableHead className="text-start">الحركة</TableHead>
              <TableHead className="text-start">الكمية</TableHead>
              <TableHead className="text-start">التكلفة</TableHead>
              <TableHead className="text-start">القيمة</TableHead>
              <TableHead className="text-start">المصدر</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {movements.map((row, index) => (
              <TableRow key={`${row.sourceType}-${row.sourceNumber}-${index}`}>
                <TableCell className="whitespace-nowrap">{displayDateTime(row.createdAt)}</TableCell>
                <TableCell><span className="font-mono text-xs text-muted-foreground">{row.itemCode}</span> {row.itemName}</TableCell>
                <TableCell>{row.warehouseName}</TableCell>
                <TableCell><Badge variant={row.direction === "OUT" ? "destructive" : "default"}>{row.direction === "OUT" ? "منصرف" : "وارد"}</Badge></TableCell>
                <TableCell>{displayQty(row.quantity)}</TableCell>
                <TableCell>{displayMoney(row.unitCost)}</TableCell>
                <TableCell className={row.valueChange < 0 ? "text-destructive" : "text-primary"}>{displayMoney(row.valueChange)}</TableCell>
                <TableCell>{STOCK_SOURCE_LABELS[row.sourceType] ?? row.sourceType} <span className="font-mono text-xs">{row.sourceNumber}</span></TableCell>
              </TableRow>
            ))}
            {!movements.length && <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">لا توجد حركات مخزون بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopStockTransfersPage() {
  const organization = await requireDesktopOrg();
  const transfers = await listDesktopStockTransfers(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="التحويلات المخزنية" description="تحويلات محلية بين المستودعات داخل تطبيق Desktop">
        <Button asChild><Link href="/desktop/erp/inventory/transfers/new">تحويل مخزني جديد</Link></Button>
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الرقم</TableHead>
              <TableHead className="text-start">التاريخ</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
              <TableHead className="text-start">إجمالي الكمية</TableHead>
              <TableHead className="text-start">قيمة الحركة</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transfers.map((transfer) => (
              <TableRow key={transfer.number}>
                <TableCell><Link className="font-semibold text-primary" href={`/desktop/erp/inventory/transfers/${transfer.number}`}>{transfer.number}</Link></TableCell>
                <TableCell>{transfer.transferDate}</TableCell>
                <TableCell><Badge variant={transfer.status === "DRAFT" ? "secondary" : "default"}>{transfer.status}</Badge></TableCell>
                <TableCell>{displayQty(transfer.totalQuantity)}</TableCell>
                <TableCell>{displayMoney(transfer.totalValue)}</TableCell>
              </TableRow>
            ))}
            {!transfers.length && <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">لا توجد تحويلات مخزنية بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopStockTransferDetailPage({ number }: { number: string }) {
  const organization = await requireDesktopOrg();
  const transfer = await getDesktopStockTransfer(organization.id, number);
  if (!transfer) return <DesktopStockTransfersPage />;
  return (
    <div className="space-y-6">
      <PageHeader title={`تحويل مخزني ${transfer.number}`} description={`تاريخ ${transfer.transferDate} | ${transfer.notes ?? "بدون ملاحظات"}`}>
        <Badge variant={transfer.status === "DRAFT" ? "secondary" : "default"}>{transfer.status}</Badge>
        {transfer.status === "DRAFT" && <DesktopConfirmButton type="stockTransfer" number={transfer.number} />}
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الصنف</TableHead>
              <TableHead className="text-start">الكود</TableHead>
              <TableHead className="text-start">الأكواد</TableHead>
              <TableHead className="text-start">من مستودع</TableHead>
              <TableHead className="text-start">إلى مستودع</TableHead>
              <TableHead className="text-start">الكمية</TableHead>
              <TableHead className="text-start">المتاح وقت الحفظ</TableHead>
              <TableHead className="text-start">التكلفة</TableHead>
              <TableHead className="text-start">القيمة</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transfer.lines.map((line, index) => (
              <TableRow key={`${line.itemCode}-${index}`}>
                <TableCell>{line.itemName}</TableCell>
                <TableCell className="font-mono text-xs">{line.itemCode}</TableCell>
                <TableCell className="max-w-72 truncate text-xs text-muted-foreground">{line.externalCodes.join(" | ") || "-"}</TableCell>
                <TableCell>{line.fromWarehouseName}</TableCell>
                <TableCell>{line.toWarehouseName}</TableCell>
                <TableCell>{displayQty(line.quantity)}</TableCell>
                <TableCell>{displayQty(line.availableQuantity)}</TableCell>
                <TableCell>{displayMoney(line.unitCost)}</TableCell>
                <TableCell className="font-semibold">{displayMoney(line.lineValue)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      <Card className="ms-auto max-w-md p-5 text-sm">
        <div className="flex justify-between"><span>إجمالي الكمية</span><strong>{displayQty(transfer.totalQuantity)}</strong></div>
        <div className="mt-3 flex justify-between border-t pt-3 text-base text-primary"><span>قيمة الحركة</span><strong>{displayMoney(transfer.totalValue)}</strong></div>
      </Card>
    </div>
  );
}

async function DesktopStockAdjustmentsPage() {
  const organization = await requireDesktopOrg();
  const adjustments = await listDesktopStockAdjustments(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="تسويات المخزون" description="مسودات وتأكيدات الجرد وتصحيح الرصيد داخل تطبيق Desktop">
        <Button asChild><Link href="/desktop/erp/inventory/adjustments/new">تسوية مخزون جديدة</Link></Button>
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الرقم</TableHead>
              <TableHead className="text-start">التاريخ</TableHead>
              <TableHead className="text-start">السبب</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
              <TableHead className="text-start">قيمة التسوية</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {adjustments.map((adjustment) => (
              <TableRow key={adjustment.number}>
                <TableCell><Link className="font-semibold text-primary" href={`/desktop/erp/inventory/adjustments/${adjustment.number}`}>{adjustment.number}</Link></TableCell>
                <TableCell>{adjustment.adjustmentDate}</TableCell>
                <TableCell>{adjustment.reason}</TableCell>
                <TableCell><Badge variant={adjustment.status === "DRAFT" ? "secondary" : "default"}>{adjustment.status}</Badge></TableCell>
                <TableCell>{displayMoney(adjustment.totalValue)}</TableCell>
              </TableRow>
            ))}
            {!adjustments.length && <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">لا توجد تسويات مخزون بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopStockAdjustmentDetailPage({ number }: { number: string }) {
  const organization = await requireDesktopOrg();
  const adjustment = await getDesktopStockAdjustment(organization.id, number);
  if (!adjustment) return <DesktopStockAdjustmentsPage />;
  return (
    <div className="space-y-6">
      <PageHeader title={`تسوية مخزون ${adjustment.number}`} description={`${adjustment.reason} | ${adjustment.adjustmentDate} | ${adjustment.notes ?? "بدون ملاحظات"}`}>
        <Badge variant={adjustment.status === "DRAFT" ? "secondary" : "default"}>{adjustment.status}</Badge>
        {adjustment.status === "DRAFT" && <DesktopConfirmButton type="stockAdjustment" number={adjustment.number} />}
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الصنف</TableHead>
              <TableHead className="text-start">الكود</TableHead>
              <TableHead className="text-start">الأكواد</TableHead>
              <TableHead className="text-start">المستودع</TableHead>
              <TableHead className="text-start">الوضع</TableHead>
              <TableHead className="text-start">القيمة المدخلة</TableHead>
              <TableHead className="text-start">المتاح وقت الحفظ</TableHead>
              <TableHead className="text-start">الفرق</TableHead>
              <TableHead className="text-start">التكلفة</TableHead>
              <TableHead className="text-start">القيمة</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {adjustment.lines.map((line, index) => (
              <TableRow key={`${line.itemCode}-${index}`}>
                <TableCell>{line.itemName}</TableCell>
                <TableCell className="font-mono text-xs">{line.itemCode}</TableCell>
                <TableCell className="max-w-72 truncate text-xs text-muted-foreground">{line.externalCodes.join(" | ") || "-"}</TableCell>
                <TableCell>{line.warehouseName}</TableCell>
                <TableCell>{line.mode === "set" ? "تعيين الرصيد" : "فرق +/-"}</TableCell>
                <TableCell>{displayQty(line.enteredValue)}</TableCell>
                <TableCell>{displayQty(line.availableQuantity)}</TableCell>
                <TableCell className={line.deltaQuantity < 0 ? "text-destructive" : "text-primary"}>{displayQty(line.deltaQuantity)}</TableCell>
                <TableCell>{displayMoney(line.unitCost)}</TableCell>
                <TableCell className="font-semibold">{displayMoney(line.lineValue)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      <Card className="ms-auto max-w-md p-5 text-sm">
        <div className="flex justify-between"><span>قيمة التسوية</span><strong>{displayMoney(adjustment.totalValue)}</strong></div>
      </Card>
    </div>
  );
}

async function DesktopInventoryReorderPage() {
  const organization = await requireDesktopOrg();
  const alerts = await listDesktopReorderAlerts(organization.id);
  const outCount = alerts.filter((row) => row.status === "OUT").length;
  const lowCount = alerts.length - outCount;
  const suggestedTotal = alerts.reduce((sum, row) => sum + row.suggestedQuantity, 0);
  return (
    <div className="space-y-6">
      <PageHeader title="تنبيهات إعادة الطلب" description={`${alerts.length} صنف عند أو تحت حد الطلب في قاعدة الديسكتوب المحلية`}>
        <Badge variant="secondary">Reorder alerts</Badge>
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-5"><p className="text-sm text-muted-foreground">أصناف نافدة</p><p className="text-2xl font-bold text-destructive">{outCount}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">أصناف منخفضة</p><p className="text-2xl font-bold text-amber-600">{lowCount}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">إجمالي مقترح طلبه</p><p className="text-2xl font-bold">{displayQty(suggestedTotal)}</p></Card>
      </div>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الكود</TableHead>
              <TableHead className="text-start">الصنف</TableHead>
              <TableHead className="text-start">المتاح</TableHead>
              <TableHead className="text-start">حد الطلب</TableHead>
              <TableHead className="text-start">الحد الأقصى</TableHead>
              <TableHead className="text-start">المقترح طلبه</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {alerts.map((row) => (
              <TableRow key={row.itemCode}>
                <TableCell className="font-mono text-xs">{row.itemCode}</TableCell>
                <TableCell>{row.itemName}</TableCell>
                <TableCell>{displayQty(row.onHand)}</TableCell>
                <TableCell>{displayQty(row.minStock)}</TableCell>
                <TableCell>{row.maxStock == null ? "-" : displayQty(row.maxStock)}</TableCell>
                <TableCell className="font-semibold">{displayQty(row.suggestedQuantity)}</TableCell>
                <TableCell>{row.status === "OUT" ? <Badge variant="destructive">نافد</Badge> : <Badge variant="secondary">منخفض</Badge>}</TableCell>
              </TableRow>
            ))}
            {!alerts.length && <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">كل الأصناف فوق حد إعادة الطلب</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopInventoryItemsPage() {
  const organization = await requireDesktopOrg();
  const rows = await listDesktopInventoryItems(organization.id);
  const totalStockValue = rows.reduce((sum, row) => sum + row.stockValue, 0);
  const activeCount = rows.filter((row) => row.isActive).length;
  return (
    <div className="space-y-6">
      <PageHeader title="الأصناف" description={`${rows.length} صنف محلي داخل قاعدة بيانات الديسكتوب`}>
        <Button asChild><Link href="/desktop/erp/inventory/items/new">صنف جديد</Link></Button>
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-5"><p className="text-sm text-muted-foreground">الأصناف النشطة</p><p className="text-2xl font-bold">{activeCount}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">إجمالي الكمية</p><p className="text-2xl font-bold">{displayQty(rows.reduce((sum, row) => sum + row.onHand, 0))}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">قيمة المخزون</p><p className="text-2xl font-bold">{displayMoney(totalStockValue)}</p></Card>
      </div>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الكود</TableHead>
              <TableHead className="text-start">الصنف</TableHead>
              <TableHead className="text-start">الأكواد</TableHead>
              <TableHead className="text-start">سعر البيع</TableHead>
              <TableHead className="text-start">المتاح</TableHead>
              <TableHead className="text-start">قيمة المخزون</TableHead>
              <TableHead className="text-start">حد الطلب</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.code}>
                <TableCell><Link className="font-mono text-xs font-semibold text-primary" href={`/desktop/erp/inventory/items/${encodeURIComponent(row.code)}`}>{row.code}</Link></TableCell>
                <TableCell>{row.name}</TableCell>
                <TableCell>{row.codeCount > 0 ? <Badge variant="secondary">{row.codeCount}</Badge> : "-"}</TableCell>
                <TableCell>{displayMoney(row.sellPrice)}</TableCell>
                <TableCell>{displayQty(row.onHand)}</TableCell>
                <TableCell>{displayMoney(row.stockValue)}</TableCell>
                <TableCell>{displayQty(row.minStock)}</TableCell>
                <TableCell><Badge variant={row.isActive ? "default" : "secondary"}>{row.isActive ? "نشط" : "متوقف"}</Badge></TableCell>
              </TableRow>
            ))}
            {!rows.length && <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">لا توجد أصناف بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopInventoryItemDetailPage({ code }: { code: string }) {
  const organization = await requireDesktopOrg();
  const item = await getDesktopInventoryItem(organization.id, decodeURIComponent(code));
  if (!item) return <DesktopInventoryItemsPage />;
  return (
    <div className="space-y-6">
      <PageHeader title={item.nameAr ?? item.nameEn ?? item.code} description={`الكود الداخلي: ${item.code}`}>
        <Badge variant={item.isActive ? "default" : "secondary"}>{item.isActive ? "نشط" : "متوقف"}</Badge>
        <Button asChild variant="outline"><Link href={`/desktop/erp/inventory/items/${encodeURIComponent(item.code)}/edit`}>تعديل الصنف</Link></Button>
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <Card className="p-4">
          <div className="grid aspect-square place-items-center overflow-hidden rounded-xl border bg-muted/40">
            {item.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.image} alt={item.nameAr ?? item.code} className="size-full object-cover" />
            ) : (
              <Icon name="Image" className="size-12 text-muted-foreground" />
            )}
          </div>
        </Card>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card className="p-5"><p className="text-sm text-muted-foreground">الاسم العربي</p><p className="font-semibold">{item.nameAr ?? "-"}</p></Card>
          <Card className="p-5"><p className="text-sm text-muted-foreground">الاسم الإنجليزي</p><p className="font-semibold">{item.nameEn ?? "-"}</p></Card>
          <Card className="p-5"><p className="text-sm text-muted-foreground">سعر البيع</p><p className="font-semibold">{displayMoney(item.sellPrice)}</p></Card>
          <Card className="p-5"><p className="text-sm text-muted-foreground">حد إعادة الطلب</p><p className="font-semibold">{displayQty(item.minStock)}</p></Card>
          <Card className="p-5"><p className="text-sm text-muted-foreground">المتاح الكلي</p><p className="font-semibold">{displayQty(item.totalQuantity)}</p></Card>
          <Card className="p-5"><p className="text-sm text-muted-foreground">قيمة المخزون</p><p className="font-semibold">{displayMoney(item.totalValue)}</p></Card>
        </div>
      </div>
      <Card className="p-5">
        <h2 className="mb-3 font-semibold">الأكواد المرتبطة</h2>
        {item.codes.length ? (
          <div className="flex flex-wrap gap-2">
            {item.codes.map((codeRow) => (
              <span key={`${codeRow.codeType}-${codeRow.code}`} className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm">
                <Badge variant={codeRow.isPrimary ? "default" : "secondary"}>{codeRow.codeType}</Badge>
                <span className="font-mono">{codeRow.code}</span>
              </span>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">لا توجد أكواد خارجية أو باركود لهذا الصنف.</p>
        )}
      </Card>
      {item.description && (
        <Card className="p-5">
          <h2 className="mb-3 font-semibold">الوصف</h2>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{item.description}</p>
        </Card>
      )}
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">المستودع</TableHead>
              <TableHead className="text-start">الكمية</TableHead>
              <TableHead className="text-start">متوسط التكلفة</TableHead>
              <TableHead className="text-start">القيمة</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {item.stock.map((row) => (
              <TableRow key={row.warehouseName}>
                <TableCell>{row.warehouseName}</TableCell>
                <TableCell>{displayQty(row.quantity)}</TableCell>
                <TableCell>{displayMoney(row.avgCost)}</TableCell>
                <TableCell className="font-semibold">{displayMoney(row.value)}</TableCell>
              </TableRow>
            ))}
            {!item.stock.length && <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">لا يوجد رصيد مخزون لهذا الصنف بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopPurchaseReceiptDetailPage({ number }: { number: string }) {
  const organization = await requireDesktopOrg();
  const receipt = await getDesktopPurchaseReceipt(organization.id, number);
  if (!receipt) return <DesktopPurchaseReceiptsPage />;
  return (
    <div className="space-y-6">
      <PageHeader title={`استلام شراء ${receipt.number}`} description={`${receipt.supplierName} | أمر ${receipt.orderNumber} | ${receipt.warehouseName} | ${receipt.receiptDate}`}>
        <Badge variant={receipt.status === "DRAFT" ? "secondary" : "default"}>{receipt.status}</Badge>
        {receipt.status === "DRAFT" && <DesktopConfirmButton type="purchaseReceipt" number={receipt.number} />}
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الصنف</TableHead>
              <TableHead className="text-start">الكود الداخلي</TableHead>
              <TableHead className="text-start">الأكواد المرتبطة</TableHead>
              <TableHead className="text-start">كمية الأمر</TableHead>
              <TableHead className="text-start">استلم سابقًا</TableHead>
              <TableHead className="text-start">الكمية المستلمة</TableHead>
              <TableHead className="text-start">المتاح قبل الاستلام</TableHead>
              <TableHead className="text-start">تكلفة الوحدة</TableHead>
              <TableHead className="text-start">القيمة</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {receipt.lines.map((line, index) => (
              <TableRow key={`${line.itemCode}-${index}`}>
                <TableCell>{line.itemName}</TableCell>
                <TableCell className="font-mono text-xs">{line.itemCode}</TableCell>
                <TableCell className="max-w-72 truncate text-xs text-muted-foreground">{line.externalCodes.join(" | ") || "-"}</TableCell>
                <TableCell>{line.orderedQuantity}</TableCell>
                <TableCell>{line.previouslyReceivedQuantity}</TableCell>
                <TableCell>{line.receivedQuantity}</TableCell>
                <TableCell>{line.availableQuantity}</TableCell>
                <TableCell>{displayMoney(line.unitCost)}</TableCell>
                <TableCell className="font-semibold">{displayMoney(line.lineValue)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      <Card className="ms-auto max-w-md p-5 text-sm">
        <div className="flex justify-between"><span>إجمالي الكمية</span><strong>{receipt.totalQuantity}</strong></div>
        <div className="mt-3 flex justify-between border-t pt-3 text-base text-primary"><span>إجمالي القيمة</span><strong>{displayMoney(receipt.totalValue)}</strong></div>
      </Card>
    </div>
  );
}

async function DesktopPurchaseInvoiceDetailPage({ number }: { number: string }) {
  const organization = await requireDesktopOrg();
  const invoice = await getDesktopPurchaseInvoice(organization.id, number);
  if (!invoice) return <DesktopPurchaseInvoicesPage />;
  return (
    <div className="space-y-6">
      <PageHeader title={`فاتورة شراء ${invoice.number}`} description={`${invoice.supplierName} | استلام ${invoice.receiptNumber} | أمر ${invoice.orderNumber} | ${invoice.invoiceDate}`}>
        <Badge variant={invoice.status === "DRAFT" ? "secondary" : "default"}>{invoice.status}</Badge>
        <Badge variant="secondary">{invoice.paymentStatus}</Badge>
        {invoice.status === "DRAFT" && <DesktopConfirmButton type="purchaseInvoice" number={invoice.number} />}
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الصنف</TableHead>
              <TableHead className="text-start">الكود الداخلي</TableHead>
              <TableHead className="text-start">الأكواد المرتبطة</TableHead>
              <TableHead className="text-start">الكمية</TableHead>
              <TableHead className="text-start">السعر</TableHead>
              <TableHead className="text-start">الخصم</TableHead>
              <TableHead className="text-start">الضريبة</TableHead>
              <TableHead className="text-start">الإجمالي</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoice.lines.map((line, index) => (
              <TableRow key={`${line.itemCode}-${index}`}>
                <TableCell>{line.itemName}</TableCell>
                <TableCell className="font-mono text-xs">{line.itemCode}</TableCell>
                <TableCell className="max-w-72 truncate text-xs text-muted-foreground">{line.externalCodes.join(" | ") || "-"}</TableCell>
                <TableCell>{line.quantity}</TableCell>
                <TableCell>{displayMoney(line.unitPrice)}</TableCell>
                <TableCell>{displayMoney(line.discountAmount)}</TableCell>
                <TableCell>{displayMoney(line.taxAmount)}</TableCell>
                <TableCell className="font-semibold">{displayMoney(line.lineTotal)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      <Card className="ms-auto max-w-md p-5 text-sm">
        <div className="flex justify-between"><span>إجمالي الفلوس</span><strong>{displayMoney(invoice.subtotal)}</strong></div>
        <div className="flex justify-between"><span>إجمالي الخصم</span><strong>{displayMoney(invoice.discountTotal)}</strong></div>
        <div className="flex justify-between"><span>إجمالي الضريبة</span><strong>{displayMoney(invoice.taxTotal)}</strong></div>
        <div className="mt-3 flex justify-between border-t pt-3 text-base text-primary"><span>الإجمالي النهائي</span><strong>{displayMoney(invoice.grandTotal)}</strong></div>
      </Card>
    </div>
  );
}

async function DesktopSupplierPaymentDetailPage({ number }: { number: string }) {
  const organization = await requireDesktopOrg();
  const payment = await getDesktopSupplierPayment(organization.id, number);
  if (!payment) return <DesktopSupplierPaymentsPage />;
  return (
    <div className="space-y-6">
      <PageHeader title={`سند دفع ${payment.number}`} description={`${payment.supplierName} | فاتورة ${payment.invoiceNumber} | ${payment.paymentDate}`}>
        <Badge variant={payment.status === "DRAFT" ? "secondary" : "default"}>{payment.status}</Badge>
        {payment.status === "DRAFT" && <DesktopConfirmButton type="supplierPayment" number={payment.number} />}
      </PageHeader>
      <Card className="p-5">
        <div className="grid gap-4 lg:grid-cols-4">
          <div><p className="text-sm text-muted-foreground">طريقة الدفع</p><p className="font-semibold">{payment.method}</p></div>
          <div><p className="text-sm text-muted-foreground">المرجع</p><p className="font-semibold">{payment.reference ?? "-"}</p></div>
          <div><p className="text-sm text-muted-foreground">إجمالي الفاتورة</p><p className="font-semibold">{displayMoney(payment.invoiceTotal)}</p></div>
          <div><p className="text-sm text-muted-foreground">مدفوع سابقًا</p><p className="font-semibold">{displayMoney(payment.previouslyPaid)}</p></div>
        </div>
      </Card>
      <Card className="ms-auto max-w-md p-5 text-sm">
        <div className="flex justify-between"><span>المتبقي قبل السند</span><strong>{displayMoney(payment.invoiceTotal - payment.previouslyPaid)}</strong></div>
        <div className="mt-3 flex justify-between border-t pt-3 text-base text-primary"><span>مبلغ السند</span><strong>{displayMoney(payment.amount)}</strong></div>
      </Card>
    </div>
  );
}

async function DesktopPurchaseReturnDetailPage({ number }: { number: string }) {
  const organization = await requireDesktopOrg();
  const purchaseReturn = await getDesktopPurchaseReturn(organization.id, number);
  if (!purchaseReturn) return <DesktopPurchaseReturnsPage />;
  return (
    <div className="space-y-6">
      <PageHeader title={`مرتجع مشتريات ${purchaseReturn.number}`} description={`${purchaseReturn.supplierName} | فاتورة ${purchaseReturn.invoiceNumber} | استلام ${purchaseReturn.receiptNumber} | ${purchaseReturn.returnDate}`}>
        <Badge variant={purchaseReturn.status === "DRAFT" ? "secondary" : "default"}>{purchaseReturn.status}</Badge>
        {purchaseReturn.status === "DRAFT" && <DesktopConfirmButton type="purchaseReturn" number={purchaseReturn.number} />}
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الصنف</TableHead>
              <TableHead className="text-start">الكود</TableHead>
              <TableHead className="text-start">المستودع</TableHead>
              <TableHead className="text-start">المفوتر</TableHead>
              <TableHead className="text-start">مرتجع سابق</TableHead>
              <TableHead className="text-start">كمية المرتجع</TableHead>
              <TableHead className="text-start">المتاح وقت الحفظ</TableHead>
              <TableHead className="text-start">السعر</TableHead>
              <TableHead className="text-start">الإجمالي</TableHead>
              <TableHead className="text-start">قيمة المخزون</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {purchaseReturn.lines.map((line, index) => (
              <TableRow key={`${line.itemCode}-${index}`}>
                <TableCell>{line.itemName}</TableCell>
                <TableCell className="font-mono text-xs">{line.itemCode}</TableCell>
                <TableCell>{line.warehouseName}</TableCell>
                <TableCell>{line.invoicedQuantity}</TableCell>
                <TableCell>{line.previouslyReturnedQuantity}</TableCell>
                <TableCell>{line.returnQuantity}</TableCell>
                <TableCell>{line.availableQuantity}</TableCell>
                <TableCell>{displayMoney(line.unitPrice)}</TableCell>
                <TableCell className="font-semibold">{displayMoney(line.lineTotal)}</TableCell>
                <TableCell>{displayMoney(line.stockValue)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      <Card className="ms-auto max-w-md p-5 text-sm">
        <div className="flex justify-between"><span>إجمالي المرتجع</span><strong>{displayMoney(purchaseReturn.grandTotal)}</strong></div>
        <div className="mt-3 flex justify-between border-t pt-3 text-base text-primary"><span>قيمة المخزون الخارج</span><strong>{displayMoney(purchaseReturn.stockValue)}</strong></div>
      </Card>
    </div>
  );
}

async function DesktopPurchaseOrderDetailPage({ number }: { number: string }) {
  const organization = await requireDesktopOrg();
  const order = await getDesktopPurchaseOrder(organization.id, number);
  if (!order) return <DesktopModulePage params={Promise.resolve({ path: ["erp", "purchases", "orders"] })} />;
  return (
    <div className="space-y-6">
      <PageHeader title={`أمر شراء ${order.number}`} description={`${order.supplierName} | ${order.warehouseName} | ${order.orderDate}`}>
        <Badge variant={order.status === "DRAFT" ? "secondary" : "default"}>{order.status}</Badge>
        {order.status === "DRAFT" && <DesktopConfirmButton type="purchase" number={order.number} />}
      </PageHeader>
      <DesktopOrderDetailTotals order={order} includeShipping />
    </div>
  );
}

async function DesktopSalesOrderDetailPage({ number }: { number: string }) {
  const organization = await requireDesktopOrg();
  const order = await getDesktopSalesOrder(organization.id, number);
  if (!order) return <DesktopModulePage params={Promise.resolve({ path: ["erp", "sales", "orders"] })} />;
  return (
    <div className="space-y-6">
      <PageHeader title={`أمر بيع ${order.number}`} description={`${order.customerName} | ${order.orderDate}`}>
        <Badge variant={order.status === "DRAFT" ? "secondary" : "default"}>{order.status}</Badge>
        {order.status === "DRAFT" && <DesktopConfirmButton type="sales" number={order.number} />}
      </PageHeader>
      <DesktopOrderDetailTotals order={order} />
    </div>
  );
}

async function DesktopSalesDeliveryDetailPage({ number }: { number: string }) {
  const organization = await requireDesktopOrg();
  const delivery = await getDesktopSalesDelivery(organization.id, number);
  if (!delivery) return <DesktopSalesDeliveriesPage />;
  return (
    <div className="space-y-6">
      <PageHeader title={`أمر صرف ${delivery.number}`} description={`${delivery.customerName} | أمر ${delivery.orderNumber} | ${delivery.deliveryDate}`}>
        <Badge variant={delivery.status === "DRAFT" ? "secondary" : "default"}>{delivery.status}</Badge>
        {delivery.status === "DRAFT" && <DesktopConfirmButton type="salesDelivery" number={delivery.number} />}
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الصنف</TableHead>
              <TableHead className="text-start">الكود</TableHead>
              <TableHead className="text-start">المستودع</TableHead>
              <TableHead className="text-start">كمية الأمر</TableHead>
              <TableHead className="text-start">صرف سابقًا</TableHead>
              <TableHead className="text-start">كمية الصرف</TableHead>
              <TableHead className="text-start">المتاح قبل الصرف</TableHead>
              <TableHead className="text-start">تكلفة الوحدة</TableHead>
              <TableHead className="text-start">قيمة الحركة</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {delivery.lines.map((line, index) => (
              <TableRow key={`${line.itemCode}-${index}`}>
                <TableCell>{line.itemName}</TableCell>
                <TableCell className="font-mono text-xs">{line.itemCode}</TableCell>
                <TableCell>{line.warehouseName}</TableCell>
                <TableCell>{line.orderedQuantity}</TableCell>
                <TableCell>{line.previouslyDeliveredQuantity}</TableCell>
                <TableCell>{line.deliveredQuantity}</TableCell>
                <TableCell>{line.availableQuantity}</TableCell>
                <TableCell>{displayMoney(line.unitCost)}</TableCell>
                <TableCell className="font-semibold">{displayMoney(line.valueChange)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopSalesInvoiceDetailPage({ number }: { number: string }) {
  const organization = await requireDesktopOrg();
  const invoice = await getDesktopSalesInvoice(organization.id, number);
  if (!invoice) return <DesktopSalesInvoicesPage />;
  return (
    <div className="space-y-6">
      <PageHeader title={`فاتورة بيع ${invoice.number}`} description={`${invoice.customerName} | صرف ${invoice.deliveryNumber} | أمر ${invoice.orderNumber} | ${invoice.invoiceDate}`}>
        <Badge variant={invoice.status === "DRAFT" ? "secondary" : "default"}>{invoice.status}</Badge>
        <Badge variant="secondary">{invoice.paymentStatus}</Badge>
        {invoice.status === "DRAFT" && <DesktopConfirmButton type="salesInvoice" number={invoice.number} />}
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الصنف</TableHead>
              <TableHead className="text-start">الكود</TableHead>
              <TableHead className="text-start">الأكواد</TableHead>
              <TableHead className="text-start">الكمية</TableHead>
              <TableHead className="text-start">السعر</TableHead>
              <TableHead className="text-start">الخصم</TableHead>
              <TableHead className="text-start">الضريبة</TableHead>
              <TableHead className="text-start">الإجمالي</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoice.lines.map((line, index) => (
              <TableRow key={`${line.itemCode}-${index}`}>
                <TableCell>{line.itemName}</TableCell>
                <TableCell className="font-mono text-xs">{line.itemCode}</TableCell>
                <TableCell className="max-w-72 truncate text-xs text-muted-foreground">{line.externalCodes.join(" | ") || "-"}</TableCell>
                <TableCell>{line.quantity}</TableCell>
                <TableCell>{displayMoney(line.unitPrice)}</TableCell>
                <TableCell>{displayMoney(line.discountAmount)}</TableCell>
                <TableCell>{displayMoney(line.taxAmount)}</TableCell>
                <TableCell className="font-semibold">{displayMoney(line.lineTotal)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      <Card className="ms-auto max-w-md p-5 text-sm">
        <div className="flex justify-between"><span>إجمالي الفلوس</span><strong>{displayMoney(invoice.subtotal)}</strong></div>
        <div className="flex justify-between"><span>إجمالي الخصم</span><strong>{displayMoney(invoice.discountTotal)}</strong></div>
        <div className="flex justify-between"><span>إجمالي الضريبة</span><strong>{displayMoney(invoice.taxTotal)}</strong></div>
        <div className="mt-3 flex justify-between border-t pt-3 text-base text-primary"><span>الإجمالي النهائي</span><strong>{displayMoney(invoice.grandTotal)}</strong></div>
      </Card>
    </div>
  );
}

async function DesktopCustomerReceiptDetailPage({ number }: { number: string }) {
  const organization = await requireDesktopOrg();
  const receipt = await getDesktopCustomerReceipt(organization.id, number);
  if (!receipt) return <DesktopCustomerReceiptsPage />;
  return (
    <div className="space-y-6">
      <PageHeader title={`سند تحصيل ${receipt.number}`} description={`${receipt.customerName} | فاتورة ${receipt.invoiceNumber} | ${receipt.receiptDate}`}>
        <Badge variant={receipt.status === "DRAFT" ? "secondary" : "default"}>{receipt.status}</Badge>
        {receipt.status === "DRAFT" && <DesktopConfirmButton type="customerReceipt" number={receipt.number} />}
      </PageHeader>
      <Card className="p-5">
        <div className="grid gap-4 lg:grid-cols-4">
          <div><p className="text-sm text-muted-foreground">طريقة التحصيل</p><p className="font-semibold">{receipt.method}</p></div>
          <div><p className="text-sm text-muted-foreground">المرجع</p><p className="font-semibold">{receipt.reference ?? "-"}</p></div>
          <div><p className="text-sm text-muted-foreground">إجمالي الفاتورة</p><p className="font-semibold">{displayMoney(receipt.invoiceTotal)}</p></div>
          <div><p className="text-sm text-muted-foreground">محصل سابقا</p><p className="font-semibold">{displayMoney(receipt.previouslyReceived)}</p></div>
        </div>
      </Card>
      <Card className="ms-auto max-w-md p-5 text-sm">
        <div className="flex justify-between"><span>المتبقي قبل السند</span><strong>{displayMoney(receipt.invoiceTotal - receipt.previouslyReceived)}</strong></div>
        <div className="mt-3 flex justify-between border-t pt-3 text-base text-primary"><span>مبلغ السند</span><strong>{displayMoney(receipt.amount)}</strong></div>
      </Card>
    </div>
  );
}

async function DesktopSalesReturnDetailPage({ number }: { number: string }) {
  const organization = await requireDesktopOrg();
  const salesReturn = await getDesktopSalesReturn(organization.id, number);
  if (!salesReturn) return <DesktopSalesReturnsPage />;
  return (
    <div className="space-y-6">
      <PageHeader title={`مرتجع مبيعات ${salesReturn.number}`} description={`${salesReturn.customerName} | فاتورة ${salesReturn.invoiceNumber} | صرف ${salesReturn.deliveryNumber} | ${salesReturn.returnDate}`}>
        <Badge variant={salesReturn.status === "DRAFT" ? "secondary" : "default"}>{salesReturn.status}</Badge>
        {salesReturn.status === "DRAFT" && <DesktopConfirmButton type="salesReturn" number={salesReturn.number} />}
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الصنف</TableHead>
              <TableHead className="text-start">الكود</TableHead>
              <TableHead className="text-start">المستودع</TableHead>
              <TableHead className="text-start">المفوتر</TableHead>
              <TableHead className="text-start">مرتجع سابق</TableHead>
              <TableHead className="text-start">كمية المرتجع</TableHead>
              <TableHead className="text-start">السعر</TableHead>
              <TableHead className="text-start">الإجمالي</TableHead>
              <TableHead className="text-start">قيمة المخزون</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {salesReturn.lines.map((line, index) => (
              <TableRow key={`${line.itemCode}-${index}`}>
                <TableCell>{line.itemName}</TableCell>
                <TableCell className="font-mono text-xs">{line.itemCode}</TableCell>
                <TableCell>{line.warehouseName}</TableCell>
                <TableCell>{line.invoicedQuantity}</TableCell>
                <TableCell>{line.previouslyReturnedQuantity}</TableCell>
                <TableCell>{line.returnQuantity}</TableCell>
                <TableCell>{displayMoney(line.unitPrice)}</TableCell>
                <TableCell className="font-semibold">{displayMoney(line.lineTotal)}</TableCell>
                <TableCell>{displayMoney(line.stockValue)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      <Card className="ms-auto max-w-md p-5 text-sm">
        <div className="flex justify-between"><span>إجمالي المرتجع</span><strong>{displayMoney(salesReturn.grandTotal)}</strong></div>
        <div className="mt-3 flex justify-between border-t pt-3 text-base text-primary"><span>قيمة المخزون الراجع</span><strong>{displayMoney(salesReturn.stockValue)}</strong></div>
      </Card>
    </div>
  );
}

function DesktopOrderDetailTotals({
  order,
  includeShipping,
}: {
  order: Awaited<ReturnType<typeof getDesktopPurchaseOrder>> | Awaited<ReturnType<typeof getDesktopSalesOrder>>;
  includeShipping?: boolean;
}) {
  if (!order) return null;
  return (
    <div className="space-y-5">
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الصنف</TableHead>
              <TableHead className="text-start">الكود الداخلي</TableHead>
              <TableHead className="text-start">الأكواد المرتبطة</TableHead>
              <TableHead className="text-start">المستودع</TableHead>
              <TableHead className="text-start">الكمية</TableHead>
              <TableHead className="text-start">المتاح وقت الحفظ</TableHead>
              <TableHead className="text-start">آخر سعر</TableHead>
              <TableHead className="text-start">السعر</TableHead>
              <TableHead className="text-start">الإجمالي</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {order.lines.map((line, index) => (
              <TableRow key={`${line.itemCode}-${index}`}>
                <TableCell>{line.itemName}</TableCell>
                <TableCell className="font-mono text-xs">{line.itemCode}</TableCell>
                <TableCell className="max-w-72 truncate text-xs text-muted-foreground">{line.externalCodes.join(" | ") || "-"}</TableCell>
                <TableCell>{line.warehouseName ?? "-"}</TableCell>
                <TableCell>{line.quantity}</TableCell>
                <TableCell>{line.availableQuantity}</TableCell>
                <TableCell>{displayMoney(line.lastPrice)}</TableCell>
                <TableCell>{displayMoney(line.unitPrice)}</TableCell>
                <TableCell className="font-semibold">{displayMoney(line.lineTotal)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      <Card className="ms-auto max-w-md p-5 text-sm">
        <div className="flex justify-between"><span>إجمالي الفلوس</span><strong>{displayMoney(order.subtotal)}</strong></div>
        {includeShipping && "shippingTotal" in order && <div className="flex justify-between"><span>إجمالي الشحن</span><strong>{displayMoney(order.shippingTotal)}</strong></div>}
        <div className="flex justify-between"><span>إجمالي الخصم</span><strong>{displayMoney(order.discountTotal)}</strong></div>
        <div className="flex justify-between"><span>إجمالي الضريبة</span><strong>{displayMoney(order.taxTotal)}</strong></div>
        <div className="mt-3 flex justify-between border-t pt-3 text-base text-primary"><span>الإجمالي النهائي</span><strong>{displayMoney(order.grandTotal)}</strong></div>
      </Card>
    </div>
  );
}

// ─── Partners pages ───────────────────────────────────────────────────────────

async function DesktopSuppliersPage() {
  const organization = await requireDesktopOrg();
  const partners = await listDesktopBusinessPartners(organization.id, "SUPPLIER");
  return (
    <div className="space-y-6">
      <PageHeader title="الموردون" description={`${partners.length} مورد مسجّل في قاعدة البيانات المحلية`}>
        <Button asChild><Link href="/desktop/erp/purchases/suppliers/new">مورد جديد</Link></Button>
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الكود</TableHead>
              <TableHead className="text-start">الاسم</TableHead>
              <TableHead className="text-start">الهاتف</TableHead>
              <TableHead className="text-start">البريد</TableHead>
              <TableHead className="text-start">الرقم الضريبي</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {partners.map((partner) => (
              <TableRow key={partner.id}>
                <TableCell className="font-mono text-xs"><Link className="text-primary" href={`/desktop/erp/purchases/suppliers/${partner.id}`}>{partner.code}</Link></TableCell>
                <TableCell className="font-medium"><Link className="hover:underline" href={`/desktop/erp/purchases/suppliers/${partner.id}`}>{partner.nameAr}</Link></TableCell>
                <TableCell>{partner.phone ?? "—"}</TableCell>
                <TableCell dir="ltr">{partner.email ?? "—"}</TableCell>
                <TableCell dir="ltr">{partner.taxNumber ?? "—"}</TableCell>
                <TableCell><Badge variant={partner.isActive ? "default" : "secondary"}>{partner.isActive ? "نشط" : "غير نشط"}</Badge></TableCell>
              </TableRow>
            ))}
            {!partners.length && <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">لا يوجد موردون بعد — أضف أول مورد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopNewSupplierPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="مورد جديد" description="إضافة مورد جديد إلى قاعدة البيانات المحلية" />
      <DesktopPartnerForm mode="create" partnerType="SUPPLIER" />
    </div>
  );
}

async function DesktopSupplierDetailPage({ id }: { id: string }) {
  const organization = await requireDesktopOrg();
  const partner = await getDesktopBusinessPartner(organization.id, id);
  if (!partner) return <div className="p-8 text-center text-muted-foreground">المورد غير موجود</div>;
  return (
    <div className="space-y-6">
      <PageHeader title={partner.nameAr} description={`مورد • ${partner.code}`}>
        <Badge variant="secondary" className="gap-2"><Icon name="HardDrive" className="size-4" />محلي</Badge>
      </PageHeader>
      <DesktopPartnerForm mode="edit" partnerType="SUPPLIER" initial={partner} />
    </div>
  );
}

async function DesktopCustomersPage() {
  const organization = await requireDesktopOrg();
  const partners = await listDesktopBusinessPartners(organization.id, "CUSTOMER");
  return (
    <div className="space-y-6">
      <PageHeader title="العملاء" description={`${partners.length} عميل مسجّل في قاعدة البيانات المحلية`}>
        <Button asChild><Link href="/desktop/erp/sales/customers/new">عميل جديد</Link></Button>
      </PageHeader>
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الكود</TableHead>
              <TableHead className="text-start">الاسم</TableHead>
              <TableHead className="text-start">الهاتف</TableHead>
              <TableHead className="text-start">البريد</TableHead>
              <TableHead className="text-start">الرقم الضريبي</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {partners.map((partner) => (
              <TableRow key={partner.id}>
                <TableCell className="font-mono text-xs"><Link className="text-primary" href={`/desktop/erp/sales/customers/${partner.id}`}>{partner.code}</Link></TableCell>
                <TableCell className="font-medium"><Link className="hover:underline" href={`/desktop/erp/sales/customers/${partner.id}`}>{partner.nameAr}</Link></TableCell>
                <TableCell>{partner.phone ?? "—"}</TableCell>
                <TableCell dir="ltr">{partner.email ?? "—"}</TableCell>
                <TableCell dir="ltr">{partner.taxNumber ?? "—"}</TableCell>
                <TableCell><Badge variant={partner.isActive ? "default" : "secondary"}>{partner.isActive ? "نشط" : "غير نشط"}</Badge></TableCell>
              </TableRow>
            ))}
            {!partners.length && <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">لا يوجد عملاء بعد — أضف أول عميل</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

async function DesktopNewCustomerPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="عميل جديد" description="إضافة عميل جديد إلى قاعدة البيانات المحلية" />
      <DesktopPartnerForm mode="create" partnerType="CUSTOMER" />
    </div>
  );
}

async function DesktopCustomerDetailPage({ id }: { id: string }) {
  const organization = await requireDesktopOrg();
  const partner = await getDesktopBusinessPartner(organization.id, id);
  if (!partner) return <div className="p-8 text-center text-muted-foreground">العميل غير موجود</div>;
  return (
    <div className="space-y-6">
      <PageHeader title={partner.nameAr} description={`عميل • ${partner.code}`}>
        <Badge variant="secondary" className="gap-2"><Icon name="HardDrive" className="size-4" />محلي</Badge>
      </PageHeader>
      <DesktopPartnerForm mode="edit" partnerType="CUSTOMER" initial={partner} />
    </div>
  );
}

// ─── Items create/edit pages ─────────────────────────────────────────────────

async function DesktopItemCreatePage() {
  return (
    <div className="space-y-6">
      <PageHeader title="صنف جديد" description="إضافة صنف جديد إلى قاعدة البيانات المحلية" />
      <DesktopItemForm mode="create" />
    </div>
  );
}

async function DesktopItemEditPage({ code }: { code: string }) {
  const organization = await requireDesktopOrg();
  const item = await getDesktopInventoryItem(organization.id, code);
  if (!item) return <div className="p-8 text-center text-muted-foreground">الصنف غير موجود</div>;
  const initial = {
    id: item.id,
    code: item.code,
    nameAr: item.nameAr,
    nameEn: item.nameEn,
    sellPrice: item.sellPrice,
    minStock: item.minStock,
    maxStock: item.maxStock,
    description: item.description,
    codes: item.codes,
  };
  return (
    <div className="space-y-6">
      <PageHeader title={`تعديل: ${item.nameAr ?? item.code}`} description={`صنف • ${item.code}`} />
      <DesktopItemForm mode="edit" initial={initial} />
    </div>
  );
}

// ─── Warehouses pages ────────────────────────────────────────────────────────

async function DesktopWarehousesPage() {
  const organization = await requireDesktopOrg();
  const warehouseList = await listDesktopWarehouses(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="المستودعات" description={`${warehouseList.length} مستودع مسجّل`}>
        <Button asChild><Link href="/desktop/erp/inventory/warehouses/new">مستودع جديد</Link></Button>
      </PageHeader>
      <DesktopWarehouseForm />
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الكود</TableHead>
              <TableHead className="text-start">الاسم</TableHead>
              <TableHead className="text-start">الموقع</TableHead>
              <TableHead className="text-start">الحالة</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {warehouseList.map((wh) => (
              <TableRow key={wh.id}>
                <TableCell className="font-mono text-xs">{wh.code}</TableCell>
                <TableCell className="font-medium">{wh.nameAr}</TableCell>
                <TableCell>{wh.location ?? "—"}</TableCell>
                <TableCell><Badge variant={wh.isActive ? "default" : "secondary"}>{wh.isActive ? "نشط" : "غير نشط"}</Badge></TableCell>
              </TableRow>
            ))}
            {!warehouseList.length && <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">لا يوجد مستودعات بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

// ─── Financial reports ───────────────────────────────────────────────────────

async function DesktopTrialBalancePage() {
  const organization = await requireDesktopOrg();
  const rows = await getDesktopTrialBalance(organization.id);
  const totalDebit = rows.reduce((s, r) => s + r.totalDebit, 0);
  const totalCredit = rows.reduce((s, r) => s + r.totalCredit, 0);
  const TYPE_LABELS: Record<string, string> = { ASSET: "أصل", LIABILITY: "التزام", EQUITY: "حقوق ملكية", REVENUE: "إيراد", EXPENSE: "مصروف" };
  return (
    <div className="space-y-6">
      <PageHeader title="ميزان المراجعة" description="أرصدة الحسابات من القيود اليومية المرحّلة" />
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-start">الكود</TableHead>
              <TableHead className="text-start">اسم الحساب</TableHead>
              <TableHead className="text-start">النوع</TableHead>
              <TableHead className="text-start">إجمالي المدين</TableHead>
              <TableHead className="text-start">إجمالي الدائن</TableHead>
              <TableHead className="text-start">الرصيد</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.accountCode}>
                <TableCell className="font-mono text-xs">{row.accountCode}</TableCell>
                <TableCell>{row.accountName}</TableCell>
                <TableCell><Badge variant="secondary">{TYPE_LABELS[row.accountType] ?? row.accountType}</Badge></TableCell>
                <TableCell>{displayMoney(row.totalDebit)}</TableCell>
                <TableCell>{displayMoney(row.totalCredit)}</TableCell>
                <TableCell className={row.balance < 0 ? "text-destructive" : ""}>{displayMoney(row.balance)}</TableCell>
              </TableRow>
            ))}
            {!rows.length && <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">لا توجد قيود مرحّلة بعد</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
      {rows.length > 0 && (
        <Card className="ms-auto max-w-md p-5 text-sm">
          <div className="flex justify-between"><span>إجمالي المدين</span><strong>{displayMoney(totalDebit)}</strong></div>
          <div className="flex justify-between"><span>إجمالي الدائن</span><strong>{displayMoney(totalCredit)}</strong></div>
          <div className={`mt-3 flex justify-between border-t pt-3 text-base ${Math.abs(totalDebit - totalCredit) < 0.01 ? "text-emerald-600" : "text-destructive"}`}>
            <span>الفرق</span><strong>{displayMoney(Math.abs(totalDebit - totalCredit))}</strong>
          </div>
        </Card>
      )}
    </div>
  );
}

async function DesktopIncomeStatementPage() {
  const organization = await requireDesktopOrg();
  const report = await getDesktopIncomeStatement(organization.id);
  return (
    <div className="space-y-6">
      <PageHeader title="قائمة الدخل" description="الإيرادات والمصروفات من القيود اليومية المرحّلة" />
      {[report.revenues, report.expenses].map((section) => (
        <Card key={section.label} className="overflow-hidden p-0">
          <div className="border-b p-4 font-semibold">{section.label}</div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-start">الكود</TableHead>
                <TableHead className="text-start">اسم الحساب</TableHead>
                <TableHead className="text-start">المبلغ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {section.rows.map((row) => (
                <TableRow key={row.accountCode}>
                  <TableCell className="font-mono text-xs">{row.accountCode}</TableCell>
                  <TableCell>{row.accountName}</TableCell>
                  <TableCell>{displayMoney(row.amount)}</TableCell>
                </TableRow>
              ))}
              {!section.rows.length && <TableRow><TableCell colSpan={3} className="py-4 text-center text-muted-foreground">لا توجد بيانات</TableCell></TableRow>}
            </TableBody>
          </Table>
          <div className="flex justify-between border-t p-4 font-semibold">
            <span>الإجمالي</span><span>{displayMoney(section.total)}</span>
          </div>
        </Card>
      ))}
      <Card className="ms-auto max-w-md p-5">
        <div className="flex justify-between border-t pt-3 text-base font-bold">
          <span>صافي الدخل / (الخسارة)</span>
          <span className={report.netIncome >= 0 ? "text-emerald-600" : "text-destructive"}>{displayMoney(report.netIncome)}</span>
        </div>
      </Card>
    </div>
  );
}

async function DesktopBalanceSheetPage() {
  const organization = await requireDesktopOrg();
  const report = await getDesktopBalanceSheet(organization.id);
  const isBalanced = Math.abs(report.assets.total - report.totalLiabilitiesAndEquity) < 0.01;
  return (
    <div className="space-y-6">
      <PageHeader title="الميزانية العمومية" description="أصول وخصوم وحقوق ملكية من القيود اليومية المرحّلة" />
      {[report.assets, report.liabilities, report.equity].map((section) => (
        <Card key={section.label} className="overflow-hidden p-0">
          <div className="border-b p-4 font-semibold">{section.label}</div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-start">الكود</TableHead>
                <TableHead className="text-start">اسم الحساب</TableHead>
                <TableHead className="text-start">المبلغ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {section.rows.map((row) => (
                <TableRow key={row.accountCode}>
                  <TableCell className="font-mono text-xs">{row.accountCode}</TableCell>
                  <TableCell>{row.accountName}</TableCell>
                  <TableCell>{displayMoney(row.amount)}</TableCell>
                </TableRow>
              ))}
              {!section.rows.length && <TableRow><TableCell colSpan={3} className="py-4 text-center text-muted-foreground">لا توجد بيانات</TableCell></TableRow>}
            </TableBody>
          </Table>
          <div className="flex justify-between border-t p-4 font-semibold">
            <span>الإجمالي</span><span>{displayMoney(section.total)}</span>
          </div>
        </Card>
      ))}
      <Card className="ms-auto max-w-md p-5 text-sm space-y-2">
        <div className="flex justify-between"><span>إجمالي الأصول</span><strong>{displayMoney(report.assets.total)}</strong></div>
        <div className="flex justify-between"><span>الالتزامات + حقوق الملكية</span><strong>{displayMoney(report.totalLiabilitiesAndEquity)}</strong></div>
        <div className={`flex justify-between border-t pt-3 text-base font-bold ${isBalanced ? "text-emerald-600" : "text-destructive"}`}>
          <span>{isBalanced ? "الميزانية متوازنة ✓" : "⚠ الميزانية غير متوازنة"}</span>
          <span>{isBalanced ? "" : displayMoney(Math.abs(report.assets.total - report.totalLiabilitiesAndEquity))}</span>
        </div>
      </Card>
    </div>
  );
}

export default async function DesktopModulePage({ params }: { params: Promise<{ path: string[] }> }) {
  await connection();
  const { path } = await params;
  const originalPath = `/${path.join("/")}`;
  if (originalPath === "/erp/purchases/orders/new") return <DesktopPurchaseOrderNewPage />;
  if (originalPath === "/erp/purchases/receipts/new") return <DesktopPurchaseReceiptNewPage />;
  if (originalPath === "/erp/purchases/invoices/new") return <DesktopPurchaseInvoiceNewPage />;
  if (originalPath === "/erp/purchases/payments/new") return <DesktopSupplierPaymentNewPage />;
  if (originalPath === "/erp/purchases/returns/new") return <DesktopPurchaseReturnNewPage />;
  if (originalPath === "/erp/purchases/suppliers/new") return <DesktopNewSupplierPage />;
  if (originalPath === "/erp/sales/orders/new") return <DesktopSalesOrderNewPage />;
  if (originalPath === "/erp/sales/deliveries/new") return <DesktopSalesDeliveryNewPage />;
  if (originalPath === "/erp/sales/invoices/new") return <DesktopSalesInvoiceNewPage />;
  if (originalPath === "/erp/sales/returns/new") return <DesktopSalesReturnNewPage />;
  if (originalPath === "/erp/sales/receipts/new") return <DesktopCustomerReceiptNewPage />;
  if (originalPath === "/erp/sales/customers/new") return <DesktopNewCustomerPage />;
  if (originalPath === "/erp/inventory/transfers/new") return <DesktopStockTransferNewPage />;
  if (originalPath === "/erp/inventory/adjustments/new") return <DesktopStockAdjustmentNewPage />;
  if (originalPath === "/erp/inventory/items/new") return <DesktopItemCreatePage />;
  if (originalPath === "/erp/accounting/journal/new") return <DesktopJournalEntryNewPage />;
  if (originalPath === "/erp/purchases") return <DesktopSuppliersPage />;
  if (originalPath === "/erp/purchases/orders") return <DesktopPurchaseOrdersPage />;
  if (originalPath === "/erp/purchases/receipts") return <DesktopPurchaseReceiptsPage />;
  if (originalPath === "/erp/purchases/invoices") return <DesktopPurchaseInvoicesPage />;
  if (originalPath === "/erp/purchases/payments") return <DesktopSupplierPaymentsPage />;
  if (originalPath === "/erp/purchases/returns") return <DesktopPurchaseReturnsPage />;
  if (originalPath === "/erp/inventory") return <DesktopInventoryDashboardPage />;
  if (originalPath === "/erp/inventory/stock") return <DesktopInventoryStockPage />;
  if (originalPath === "/erp/inventory/ledger") return <DesktopInventoryLedgerPage />;
  if (originalPath === "/erp/inventory/transfers") return <DesktopStockTransfersPage />;
  if (originalPath === "/erp/inventory/adjustments") return <DesktopStockAdjustmentsPage />;
  if (originalPath === "/erp/inventory/reorder") return <DesktopInventoryReorderPage />;
  if (originalPath === "/erp/inventory/items") return <DesktopInventoryItemsPage />;
  if (originalPath === "/erp/inventory/warehouses") return <DesktopWarehousesPage />;
  if (originalPath === "/erp/accounting") return <DesktopAccountingDashboardPage />;
  if (originalPath === "/erp/accounting/chart") return <DesktopChartAccountsPage />;
  if (originalPath === "/erp/accounting/journal") return <DesktopJournalEntriesPage />;
  if (originalPath === "/erp/accounting/ledger") return <DesktopAccountingLedgerPage />;
  if (originalPath === "/erp/sales") return <DesktopCustomersPage />;
  if (originalPath === "/erp/sales/orders") return <DesktopSalesOrdersPage />;
  if (originalPath === "/erp/sales/deliveries") return <DesktopSalesDeliveriesPage />;
  if (originalPath === "/erp/sales/invoices") return <DesktopSalesInvoicesPage />;
  if (originalPath === "/erp/sales/returns") return <DesktopSalesReturnsPage />;
  if (originalPath === "/erp/sales/receipts") return <DesktopCustomerReceiptsPage />;
  if (originalPath === "/erp/reports") return <DesktopTrialBalancePage />;
  if (originalPath === "/erp/reports/income-statement") return <DesktopIncomeStatementPage />;
  if (originalPath === "/erp/reports/balance-sheet") return <DesktopBalanceSheetPage />;
  if (path.length === 4 && path[0] === "erp" && path[1] === "purchases" && path[2] === "orders") {
    return <DesktopPurchaseOrderDetailPage number={path[3]} />;
  }
  if (path.length === 4 && path[0] === "erp" && path[1] === "accounting" && path[2] === "journal") {
    return <DesktopJournalEntryDetailPage number={path[3]} />;
  }
  if (path.length === 4 && path[0] === "erp" && path[1] === "purchases" && path[2] === "receipts") {
    return <DesktopPurchaseReceiptDetailPage number={path[3]} />;
  }
  if (path.length === 4 && path[0] === "erp" && path[1] === "purchases" && path[2] === "invoices") {
    return <DesktopPurchaseInvoiceDetailPage number={path[3]} />;
  }
  if (path.length === 4 && path[0] === "erp" && path[1] === "purchases" && path[2] === "payments") {
    return <DesktopSupplierPaymentDetailPage number={path[3]} />;
  }
  if (path.length === 4 && path[0] === "erp" && path[1] === "purchases" && path[2] === "returns") {
    return <DesktopPurchaseReturnDetailPage number={path[3]} />;
  }
  if (path.length === 4 && path[0] === "erp" && path[1] === "sales" && path[2] === "orders") {
    return <DesktopSalesOrderDetailPage number={path[3]} />;
  }
  if (path.length === 4 && path[0] === "erp" && path[1] === "sales" && path[2] === "deliveries") {
    return <DesktopSalesDeliveryDetailPage number={path[3]} />;
  }
  if (path.length === 4 && path[0] === "erp" && path[1] === "sales" && path[2] === "invoices") {
    return <DesktopSalesInvoiceDetailPage number={path[3]} />;
  }
  if (path.length === 4 && path[0] === "erp" && path[1] === "sales" && path[2] === "returns") {
    return <DesktopSalesReturnDetailPage number={path[3]} />;
  }
  if (path.length === 4 && path[0] === "erp" && path[1] === "sales" && path[2] === "receipts") {
    return <DesktopCustomerReceiptDetailPage number={path[3]} />;
  }
  if (path.length === 4 && path[0] === "erp" && path[1] === "inventory" && path[2] === "transfers") {
    return <DesktopStockTransferDetailPage number={path[3]} />;
  }
  if (path.length === 4 && path[0] === "erp" && path[1] === "inventory" && path[2] === "adjustments") {
    return <DesktopStockAdjustmentDetailPage number={path[3]} />;
  }
  if (path.length === 4 && path[0] === "erp" && path[1] === "inventory" && path[2] === "items" && path[3] !== "new") {
    return <DesktopInventoryItemDetailPage code={path[3]} />;
  }
  if (path.length === 5 && path[0] === "erp" && path[1] === "inventory" && path[2] === "items" && path[4] === "edit") {
    return <DesktopItemEditPage code={path[3]} />;
  }
  if (path.length === 4 && path[0] === "erp" && path[1] === "purchases" && path[2] === "suppliers") {
    return <DesktopSupplierDetailPage id={path[3]} />;
  }
  if (path.length === 4 && path[0] === "erp" && path[1] === "sales" && path[2] === "customers") {
    return <DesktopCustomerDetailPage id={path[3]} />;
  }
  const section = NAV.find(
    (candidate) =>
      candidate.headingHref === originalPath ||
      candidate.items.some((item) => item.href === originalPath),
  );
  const item = section?.items.find((candidate) => candidate.href === originalPath);
  const title = item?.label ?? section?.heading ?? (originalPath === "/profile" ? "الملف الشخصي" : originalPath === "/notifications" ? "الإشعارات" : "SellerCtrl Desktop");

  return (
    <div className="space-y-6">
      <PageHeader title={title} description={section?.heading ? `ضمن موديول ${section.heading}` : "مساحة محلية داخل تطبيق Desktop"}>
        <Badge variant="secondary" className="gap-2"><Icon name="HardDrive" className="size-4" />محلي</Badge>
      </PageHeader>

      <Card className="p-5">
        <div className="mb-4 flex items-center gap-3">
          <div className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
            <Icon name={item?.icon ?? section?.icon ?? "LayoutDashboard"} className="size-6" />
          </div>
          <div>
            <h2 className="font-semibold">{title}</h2>
            <p className="text-sm text-muted-foreground">واجهة Desktop بنفس هوية النظام، ومصدر البيانات المحلي قيد الربط بهذه الشاشة.</p>
          </div>
        </div>

        {section && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {section.items.map((entry) => (
              <Link key={entry.href} href={`/desktop${entry.href}`} className="flex items-center gap-3 rounded-xl border p-3 transition hover:border-primary/40 hover:bg-accent/40">
                <Icon name={entry.icon} className="size-5 text-primary" />
                <span className="font-medium">{entry.label}</span>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
