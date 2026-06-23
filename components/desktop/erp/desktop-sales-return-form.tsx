"use client";

import { useMemo, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createDesktopSalesReturnAction } from "@/app/(desktop)/desktop/actions/erp-documents";
import type { DesktopSalesReturnDraftInvoice } from "@/lib/desktop/erp-data";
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

export function DesktopSalesReturnForm({ invoices }: { invoices: DesktopSalesReturnDraftInvoice[] }) {
  const [pending, startTransition] = useTransition();
  const [salesInvoiceId, setSalesInvoiceId] = useState(invoices[0]?.id ?? "");
  const [returnDate, setReturnDate] = useState(today());
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const selectedInvoice = useMemo(
    () => invoices.find((invoice) => invoice.id === salesInvoiceId) ?? invoices[0],
    [invoices, salesInvoiceId],
  );
  const lines = useMemo(() => selectedInvoice?.lines ?? [], [selectedInvoice]);
  const totals = useMemo(() => {
    let subtotal = 0;
    let stockValue = 0;
    for (const line of lines) {
      const quantity = Math.min(quantities[line.id] ?? 0, line.remainingQuantity);
      subtotal += quantity * line.unitPrice;
      stockValue += quantity * line.unitCost;
    }
    return { subtotal, grand: subtotal, stockValue };
  }, [lines, quantities]);

  const changeInvoice = (invoiceId: string) => {
    setSalesInvoiceId(invoiceId);
    setQuantities({});
  };

  const submit = () => {
    if (!selectedInvoice) return toast.error("لا توجد فاتورة بيع مؤكدة قابلة للمرتجع");
    const payloadLines = lines
      .map((line) => ({
        salesInvoiceLineId: line.id,
        returnQuantity: quantities[line.id] ?? 0,
        discountAmount: 0,
        taxAmount: 0,
      }))
      .filter((line) => line.returnQuantity > 0);
    if (!payloadLines.length) return toast.error("أدخل كمية مرتجع لبند واحد على الأقل");
    const over = payloadLines.some((line) => {
      const original = lines.find((candidate) => candidate.id === line.salesInvoiceLineId);
      return original ? line.returnQuantity > original.remainingQuantity : true;
    });
    if (over) return toast.error("لا يمكن إرجاع كمية أكبر من المتاح");
    startTransition(async () => {
      const result = await createDesktopSalesReturnAction({
        salesInvoiceId: selectedInvoice.id,
        returnDate,
        reason,
        notes,
        lines: payloadLines,
      });
      if (!result.ok) toast.error(result.error ?? "تعذر حفظ مرتجع المبيعات");
    });
  };

  if (!invoices.length) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-muted-foreground">
          لا توجد فواتير بيع مؤكدة بها كميات قابلة للمرتجع.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader><CardTitle>بيانات مرتجع المبيعات</CardTitle></CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-5">
          <div className="space-y-2">
            <Label>فاتورة البيع</Label>
            <select className={selectClass} value={salesInvoiceId} onChange={(event) => changeInvoice(event.target.value)}>
              {invoices.map((invoice) => <option key={invoice.id} value={invoice.id}>{invoice.number}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <Label>أمر الصرف</Label>
            <div className="flex h-10 items-center rounded-xl border bg-muted/40 px-3 text-sm font-medium">{selectedInvoice?.deliveryNumber}</div>
          </div>
          <div className="space-y-2">
            <Label>العميل</Label>
            <div className="flex h-10 items-center rounded-xl border bg-muted/40 px-3 text-sm font-medium">{selectedInvoice?.customerName}</div>
          </div>
          <div className="space-y-2">
            <Label>تاريخ المرتجع</Label>
            <Input type="date" value={returnDate} onChange={(event) => setReturnDate(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>سبب المرتجع</Label>
            <Input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="اختياري" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>بنود المرتجع</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto rounded-xl border p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-start">الصنف</TableHead>
                <TableHead className="text-start">الكود</TableHead>
                <TableHead className="text-start">المستودع</TableHead>
                <TableHead className="text-start">المفوتر</TableHead>
                <TableHead className="text-start">مرتجع سابق</TableHead>
                <TableHead className="text-start">المتاح</TableHead>
                <TableHead className="text-start">كمية المرتجع</TableHead>
                <TableHead className="text-start">السعر</TableHead>
                <TableHead className="text-start">الإجمالي</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lines.map((line) => {
                const quantity = quantities[line.id] ?? 0;
                return (
                  <TableRow key={line.id}>
                    <TableCell>{line.itemName}</TableCell>
                    <TableCell className="font-mono text-xs">{line.itemCode}</TableCell>
                    <TableCell>{line.warehouseName}</TableCell>
                    <TableCell>{qty(line.invoicedQuantity)}</TableCell>
                    <TableCell>{qty(line.previouslyReturnedQuantity)}</TableCell>
                    <TableCell>{qty(line.remainingQuantity)}</TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="0"
                        max={line.remainingQuantity}
                        step="0.001"
                        value={quantity}
                        onChange={(event) => setQuantities((current) => ({ ...current, [line.id]: Number(event.target.value) }))}
                      />
                    </TableCell>
                    <TableCell>{money(line.unitPrice)}</TableCell>
                    <TableCell className="font-semibold">{money(Math.min(quantity, line.remainingQuantity) * line.unitPrice)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="grid gap-5 pt-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-2">
            <Label>ملاحظات</Label>
            <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="اختياري" />
            <p className="text-xs text-muted-foreground">الحفظ ينشئ مسودة فقط. التأكيد يرجع المخزون لنفس مستودع الصرف ولا ينشئ قيد محاسبي تلقائي.</p>
          </div>
          <div className="space-y-2 rounded-2xl border bg-muted/30 p-4 text-sm">
            <div className="flex justify-between"><span>إجمالي المرتجع</span><strong>{money(totals.grand)}</strong></div>
            <div className="flex justify-between"><span>قيمة المخزون الراجع</span><strong>{money(totals.stockValue)}</strong></div>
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
