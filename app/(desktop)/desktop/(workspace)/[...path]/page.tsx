import Link from "next/link";
import { connection } from "next/server";
import { NAV } from "@/components/app-shell/nav-config";
import { DesktopConfirmButton } from "@/components/desktop/erp/desktop-confirm-button";
import { DesktopOrderForm } from "@/components/desktop/erp/desktop-order-form";
import { Icon } from "@/components/icon";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  getDesktopActiveOrganization,
  getDesktopErpDraftData,
  getDesktopPurchaseOrder,
  getDesktopSalesOrder,
  listDesktopPurchaseOrders,
  listDesktopSalesOrders,
} from "@/lib/desktop/erp-data";
import { getDesktopCurrentUser } from "@/lib/desktop/session";
import { fromScaledInteger } from "@/lib/desktop/scaled-number";

const money = (value: number) => Number(fromScaledInteger(value)).toLocaleString("ar-EG-u-nu-latn", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const displayMoney = (value: number) => value.toLocaleString("ar-EG-u-nu-latn", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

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

export default async function DesktopModulePage({ params }: { params: Promise<{ path: string[] }> }) {
  await connection();
  const { path } = await params;
  const originalPath = `/${path.join("/")}`;
  if (originalPath === "/erp/purchases/orders/new") return <DesktopPurchaseOrderNewPage />;
  if (originalPath === "/erp/sales/orders/new") return <DesktopSalesOrderNewPage />;
  if (originalPath === "/erp/purchases/orders") return <DesktopPurchaseOrdersPage />;
  if (originalPath === "/erp/sales/orders") return <DesktopSalesOrdersPage />;
  if (path.length === 4 && path[0] === "erp" && path[1] === "purchases" && path[2] === "orders") {
    return <DesktopPurchaseOrderDetailPage number={path[3]} />;
  }
  if (path.length === 4 && path[0] === "erp" && path[1] === "sales" && path[2] === "orders") {
    return <DesktopSalesOrderDetailPage number={path[3]} />;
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
