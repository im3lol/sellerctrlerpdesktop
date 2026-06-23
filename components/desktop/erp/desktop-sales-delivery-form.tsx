"use client";

import { useMemo, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createDesktopSalesDeliveryAction } from "@/app/(desktop)/desktop/actions/erp-documents";
import type { DesktopSalesDeliveryDraftOrder } from "@/lib/desktop/erp-data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

const selectClass = "h-10 w-full rounded-xl border border-input bg-background px-3 text-sm shadow-sm";
const today = () => new Date().toISOString().slice(0, 10);
const qty = (value: number) => value.toLocaleString("ar-EG-u-nu-latn", { maximumFractionDigits: 3 });
const money = (value: number) => value.toLocaleString("ar-EG-u-nu-latn", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function DesktopSalesDeliveryForm({ orders }: { orders: DesktopSalesDeliveryDraftOrder[] }) {
  const [pending, startTransition] = useTransition();
  const [salesOrderId, setSalesOrderId] = useState(orders[0]?.id ?? "");
  const [deliveryDate, setDeliveryDate] = useState(today());
  const [notes, setNotes] = useState("");
  const selectedOrder = useMemo(() => orders.find((order) => order.id === salesOrderId) ?? orders[0], [orders, salesOrderId]);
  const [quantities, setQuantities] = useState<Record<string, number>>(() =>
    Object.fromEntries((orders[0]?.lines ?? []).map((line) => [line.id, Math.min(line.remainingQuantity, line.availableQuantity)])),
  );
  const lines = useMemo(() => selectedOrder?.lines ?? [], [selectedOrder]);
  const totals = useMemo(() => {
    const totalQuantity = lines.reduce((sum, line) => sum + (quantities[line.id] ?? 0), 0);
    const totalValue = lines.reduce((sum, line) => sum + (quantities[line.id] ?? 0) * line.unitCost, 0);
    return { totalQuantity, totalValue };
  }, [lines, quantities]);

  const changeOrder = (orderId: string) => {
    const order = orders.find((candidate) => candidate.id === orderId);
    setSalesOrderId(orderId);
    setQuantities(Object.fromEntries((order?.lines ?? []).map((line) => [line.id, Math.min(line.remainingQuantity, line.availableQuantity)])));
  };

  const submit = () => {
    if (!selectedOrder) return toast.error("لا يوجد أمر بيع مؤكد للصرف");
    if (lines.some((line) => (quantities[line.id] ?? 0) > line.remainingQuantity)) return toast.error("لا يمكن صرف كمية أكبر من المتبقي");
    if (lines.some((line) => (quantities[line.id] ?? 0) > line.availableQuantity)) return toast.error("لا يمكن صرف كمية أكبر من المتاح");
    const payloadLines = lines
      .map((line) => ({ salesOrderLineId: line.id, deliveredQuantity: quantities[line.id] ?? 0 }))
      .filter((line) => line.deliveredQuantity > 0);
    if (!payloadLines.length) return toast.error("أدخل كمية صرف على الأقل");
    startTransition(async () => {
      const result = await createDesktopSalesDeliveryAction({
        salesOrderId: selectedOrder.id,
        deliveryDate,
        notes,
        lines: payloadLines,
      });
      if (!result.ok) toast.error(result.error ?? "تعذر حفظ أمر الصرف");
    });
  };

  if (!orders.length) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-muted-foreground">
          لا يوجد أوامر بيع مؤكدة ومفتوحة للصرف. أكد أمر بيع أولًا ثم ارجع هنا.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader><CardTitle>بيانات أمر الصرف</CardTitle></CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-2">
            <Label>أمر البيع</Label>
            <select className={selectClass} value={salesOrderId} onChange={(event) => changeOrder(event.target.value)}>
              {orders.map((order) => <option key={order.id} value={order.id}>{order.number}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <Label>العميل</Label>
            <div className="flex h-10 items-center rounded-xl border bg-muted/40 px-3 text-sm font-medium">{selectedOrder?.customerName}</div>
          </div>
          <div className="space-y-2">
            <Label>تاريخ الصرف</Label>
            <Input type="date" value={deliveryDate} onChange={(event) => setDeliveryDate(event.target.value)} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>الأصناف المصروفة</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="overflow-x-auto rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-start">الصنف</TableHead>
                  <TableHead className="text-start">الكود</TableHead>
                  <TableHead className="text-start">المستودع</TableHead>
                  <TableHead className="text-start">كمية الأمر</TableHead>
                  <TableHead className="text-start">صرف سابقًا</TableHead>
                  <TableHead className="text-start">المتبقي</TableHead>
                  <TableHead className="text-start">المتاح</TableHead>
                  <TableHead className="text-start">كمية الصرف</TableHead>
                  <TableHead className="text-start">تكلفة الوحدة</TableHead>
                  <TableHead className="text-start">قيمة الحركة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lines.map((line) => {
                  const deliveredQuantity = quantities[line.id] ?? 0;
                  return (
                    <TableRow key={line.id}>
                      <TableCell>{line.itemName}</TableCell>
                      <TableCell className="font-mono text-xs">{line.itemCode}</TableCell>
                      <TableCell>{line.warehouseName}</TableCell>
                      <TableCell>{qty(line.orderedQuantity)}</TableCell>
                      <TableCell>{qty(line.previouslyDeliveredQuantity)}</TableCell>
                      <TableCell>{qty(line.remainingQuantity)}</TableCell>
                      <TableCell>{qty(line.availableQuantity)}</TableCell>
                      <TableCell>
                        <Input type="number" min="0" max={Math.min(line.remainingQuantity, line.availableQuantity)} step="0.01" value={deliveredQuantity} onChange={(event) => setQuantities((current) => ({ ...current, [line.id]: Number(event.target.value) }))} />
                      </TableCell>
                      <TableCell>{money(line.unitCost)}</TableCell>
                      <TableCell className="font-semibold">{money(deliveredQuantity * line.unitCost)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="grid gap-5 pt-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-2">
            <Label>ملاحظات</Label>
            <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="اختياري" />
            <p className="text-xs text-muted-foreground">الحفظ ينشئ مسودة فقط. خصم المخزون يحصل عند التأكيد.</p>
          </div>
          <div className="space-y-2 rounded-2xl border bg-muted/30 p-4 text-sm">
            <div className="flex justify-between"><span>إجمالي الكمية</span><strong>{qty(totals.totalQuantity)}</strong></div>
            <div className="flex justify-between"><span>قيمة الحركة</span><strong>{money(totals.totalValue)}</strong></div>
            <Button className="mt-4 w-full" onClick={submit} disabled={pending}>{pending && <Loader2 className="size-4 animate-spin" />}حفظ كمسودة</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
