"use client";

import { useMemo, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createDesktopPurchaseReceiptAction } from "@/app/(desktop)/desktop/actions/erp-documents";
import type { DesktopPurchaseReceiptDraftOrder } from "@/lib/desktop/erp-data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

const selectClass = "h-10 w-full rounded-xl border border-input bg-background px-3 text-sm shadow-sm";
const today = () => new Date().toISOString().slice(0, 10);
const number = (value: number) => value.toLocaleString("ar-EG-u-nu-latn", { maximumFractionDigits: 3 });
const money = (value: number) => value.toLocaleString("ar-EG-u-nu-latn", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function DesktopPurchaseReceiptForm({ orders }: { orders: DesktopPurchaseReceiptDraftOrder[] }) {
  const [pending, startTransition] = useTransition();
  const [purchaseOrderId, setPurchaseOrderId] = useState(orders[0]?.id ?? "");
  const [receiptDate, setReceiptDate] = useState(today());
  const [notes, setNotes] = useState("");
  const selectedOrder = useMemo(
    () => orders.find((order) => order.id === purchaseOrderId) ?? orders[0],
    [orders, purchaseOrderId],
  );
  const [quantities, setQuantities] = useState<Record<string, number>>(() =>
    Object.fromEntries((orders[0]?.lines ?? []).map((line) => [line.id, line.remainingQuantity])),
  );

  const lines = useMemo(() => selectedOrder?.lines ?? [], [selectedOrder]);
  const totals = useMemo(() => {
    const totalQuantity = lines.reduce((sum, line) => sum + (quantities[line.id] ?? 0), 0);
    const totalValue = lines.reduce((sum, line) => sum + (quantities[line.id] ?? 0) * line.unitCost, 0);
    return { totalQuantity, totalValue };
  }, [lines, quantities]);

  const changeOrder = (orderId: string) => {
    const order = orders.find((candidate) => candidate.id === orderId);
    setPurchaseOrderId(orderId);
    setQuantities(Object.fromEntries((order?.lines ?? []).map((line) => [line.id, line.remainingQuantity])));
  };

  const submit = () => {
    if (!selectedOrder) return toast.error("لا يوجد أمر شراء مؤكد للاستلام");
    const payloadLines = lines
      .map((line) => ({ purchaseOrderLineId: line.id, receivedQuantity: quantities[line.id] ?? 0 }))
      .filter((line) => line.receivedQuantity > 0);
    if (!payloadLines.length) return toast.error("أدخل كمية مستلمة على الأقل");
    if (lines.some((line) => (quantities[line.id] ?? 0) > line.remainingQuantity)) {
      return toast.error("لا يمكن استلام كمية أكبر من المتبقي");
    }
    startTransition(async () => {
      const result = await createDesktopPurchaseReceiptAction({
        purchaseOrderId: selectedOrder.id,
        receiptDate,
        notes,
        lines: payloadLines,
      });
      if (!result.ok) toast.error(result.error ?? "تعذر حفظ استلام الشراء");
    });
  };

  if (!orders.length) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-muted-foreground">
          لا يوجد أوامر شراء مؤكدة ومفتوحة للاستلام. أكد أمر شراء أولًا ثم ارجع هنا.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>بيانات استلام الشراء</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-4">
          <div className="space-y-2">
            <Label>أمر الشراء</Label>
            <select className={selectClass} value={purchaseOrderId} onChange={(event) => changeOrder(event.target.value)}>
              {orders.map((order) => (
                <option key={order.id} value={order.id}>{order.number}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>المورد</Label>
            <div className="flex h-10 items-center rounded-xl border bg-muted/40 px-3 text-sm font-medium">{selectedOrder?.supplierName}</div>
          </div>
          <div className="space-y-2">
            <Label>مستودع الاستلام</Label>
            <div className="flex h-10 items-center rounded-xl border bg-muted/40 px-3 text-sm font-medium">{selectedOrder?.warehouseName}</div>
          </div>
          <div className="space-y-2">
            <Label>تاريخ الاستلام</Label>
            <Input type="date" value={receiptDate} onChange={(event) => setReceiptDate(event.target.value)} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>الأصناف المستلمة</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="overflow-x-auto rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-start">الصنف</TableHead>
                  <TableHead className="text-start">الكود الداخلي</TableHead>
                  <TableHead className="text-start">كل الأكواد</TableHead>
                  <TableHead className="text-start">كمية الأمر</TableHead>
                  <TableHead className="text-start">استلم سابقًا</TableHead>
                  <TableHead className="text-start">المتبقي</TableHead>
                  <TableHead className="text-start">المتاح قبل الاستلام</TableHead>
                  <TableHead className="text-start">الكمية المستلمة</TableHead>
                  <TableHead className="text-start">تكلفة الوحدة</TableHead>
                  <TableHead className="text-start">القيمة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lines.map((line) => {
                  const receivedQuantity = quantities[line.id] ?? 0;
                  return (
                    <TableRow key={line.id}>
                      <TableCell>{line.itemName}</TableCell>
                      <TableCell className="font-mono text-xs">{line.itemCode}</TableCell>
                      <TableCell className="max-w-72 truncate text-xs text-muted-foreground">{line.externalCodes.join(" | ") || "-"}</TableCell>
                      <TableCell>{number(line.orderedQuantity)}</TableCell>
                      <TableCell>{number(line.previouslyReceivedQuantity)}</TableCell>
                      <TableCell>{number(line.remainingQuantity)}</TableCell>
                      <TableCell>{number(line.availableQuantity)}</TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min="0"
                          max={line.remainingQuantity}
                          step="0.01"
                          value={receivedQuantity}
                          onChange={(event) => setQuantities((current) => ({ ...current, [line.id]: Number(event.target.value) }))}
                        />
                      </TableCell>
                      <TableCell>{money(line.unitCost)}</TableCell>
                      <TableCell className="font-semibold">{money(receivedQuantity * line.unitCost)}</TableCell>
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
            <p className="text-xs text-muted-foreground">الحفظ ينشئ مسودة فقط. تحديث المخزون يحصل عند التأكيد من صفحة الاستلام.</p>
          </div>
          <div className="space-y-2 rounded-2xl border bg-muted/30 p-4 text-sm">
            <div className="flex justify-between"><span>إجمالي الكمية</span><strong>{number(totals.totalQuantity)}</strong></div>
            <div className="flex justify-between"><span>إجمالي القيمة</span><strong>{money(totals.totalValue)}</strong></div>
            <Button className="mt-4 w-full" onClick={submit} disabled={pending}>
              {pending && <Loader2 className="size-4 animate-spin" />}
              حفظ كمسودة
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
