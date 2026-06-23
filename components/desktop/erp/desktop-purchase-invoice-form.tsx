"use client";

import { useMemo, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createDesktopPurchaseInvoiceAction } from "@/app/(desktop)/desktop/actions/erp-documents";
import type { DesktopPurchaseInvoiceDraftReceipt } from "@/lib/desktop/erp-data";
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

export function DesktopPurchaseInvoiceForm({ receipts }: { receipts: DesktopPurchaseInvoiceDraftReceipt[] }) {
  const [pending, startTransition] = useTransition();
  const [purchaseReceiptId, setPurchaseReceiptId] = useState(receipts[0]?.id ?? "");
  const [invoiceDate, setInvoiceDate] = useState(today());
  const [supplierInvoiceNumber, setSupplierInvoiceNumber] = useState("");
  const [notes, setNotes] = useState("");
  const selectedReceipt = useMemo(
    () => receipts.find((receipt) => receipt.id === purchaseReceiptId) ?? receipts[0],
    [receipts, purchaseReceiptId],
  );
  const [discounts, setDiscounts] = useState<Record<string, number>>({});
  const [taxes, setTaxes] = useState<Record<string, string>>({});

  const lines = useMemo(() => selectedReceipt?.lines ?? [], [selectedReceipt]);
  const totals = useMemo(() => {
    const subtotal = lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
    const discount = lines.reduce((sum, line) => sum + (discounts[line.id] ?? 0), 0);
    const tax = lines.reduce((sum, line) => sum + Number(taxes[line.id] || 0), 0);
    return { subtotal, discount, tax, grand: subtotal - discount + tax };
  }, [discounts, lines, taxes]);

  const changeReceipt = (receiptId: string) => {
    setPurchaseReceiptId(receiptId);
    setDiscounts({});
    setTaxes({});
  };

  const submit = () => {
    if (!selectedReceipt) return toast.error("لا يوجد استلام مؤكد جاهز للفوترة");
    const payloadLines = lines.map((line) => ({
      purchaseReceiptLineId: line.id,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      discountAmount: discounts[line.id] ?? 0,
      taxAmount: Number(taxes[line.id] || 0),
    }));
    startTransition(async () => {
      const result = await createDesktopPurchaseInvoiceAction({
        purchaseReceiptId: selectedReceipt.id,
        invoiceDate,
        supplierInvoiceNumber,
        notes,
        lines: payloadLines,
      });
      if (!result.ok) toast.error(result.error ?? "تعذر حفظ فاتورة الشراء");
    });
  };

  if (!receipts.length) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-muted-foreground">
          لا يوجد استلام شراء مؤكد وغير مفوتر. أكد استلام شراء أولًا ثم ارجع هنا.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>بيانات فاتورة الشراء</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-5">
          <div className="space-y-2">
            <Label>إذن الاستلام</Label>
            <select className={selectClass} value={purchaseReceiptId} onChange={(event) => changeReceipt(event.target.value)}>
              {receipts.map((receipt) => (
                <option key={receipt.id} value={receipt.id}>{receipt.number}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>أمر الشراء</Label>
            <div className="flex h-10 items-center rounded-xl border bg-muted/40 px-3 text-sm font-medium">{selectedReceipt?.orderNumber}</div>
          </div>
          <div className="space-y-2">
            <Label>المورد</Label>
            <div className="flex h-10 items-center rounded-xl border bg-muted/40 px-3 text-sm font-medium">{selectedReceipt?.supplierName}</div>
          </div>
          <div className="space-y-2">
            <Label>تاريخ الفاتورة</Label>
            <Input type="date" value={invoiceDate} onChange={(event) => setInvoiceDate(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>رقم فاتورة المورد</Label>
            <Input value={supplierInvoiceNumber} onChange={(event) => setSupplierInvoiceNumber(event.target.value)} placeholder="اختياري" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>بنود الفاتورة</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto rounded-xl border p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-start">الصنف</TableHead>
                <TableHead className="text-start">الكود الداخلي</TableHead>
                <TableHead className="text-start">كل الأكواد</TableHead>
                <TableHead className="text-start">الكمية المستلمة</TableHead>
                <TableHead className="text-start">السعر</TableHead>
                <TableHead className="text-start">الخصم</TableHead>
                <TableHead className="text-start">الضريبة</TableHead>
                <TableHead className="text-start">الإجمالي</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lines.map((line) => {
                const discount = discounts[line.id] ?? 0;
                const tax = Number(taxes[line.id] || 0);
                const lineTotal = line.quantity * line.unitPrice - discount + tax;
                return (
                  <TableRow key={line.id}>
                    <TableCell>{line.itemName}</TableCell>
                    <TableCell className="font-mono text-xs">{line.itemCode}</TableCell>
                    <TableCell className="max-w-72 truncate text-xs text-muted-foreground">{line.externalCodes.join(" | ") || "-"}</TableCell>
                    <TableCell>{qty(line.quantity)}</TableCell>
                    <TableCell>{money(line.unitPrice)}</TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={discount}
                        onChange={(event) => setDiscounts((current) => ({ ...current, [line.id]: Number(event.target.value) }))}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        inputMode="decimal"
                        value={taxes[line.id] ?? ""}
                        onChange={(event) => setTaxes((current) => ({ ...current, [line.id]: event.target.value }))}
                        placeholder="فارغة = شامل"
                      />
                    </TableCell>
                    <TableCell className="font-semibold">{money(lineTotal)}</TableCell>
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
            <p className="text-xs text-muted-foreground">الحفظ ينشئ مسودة فقط. الدفع وسندات الدفع خطوة مستقلة لاحقًا.</p>
          </div>
          <div className="space-y-2 rounded-2xl border bg-muted/30 p-4 text-sm">
            <div className="flex justify-between"><span>إجمالي الفلوس</span><strong>{money(totals.subtotal)}</strong></div>
            <div className="flex justify-between"><span>إجمالي الخصم</span><strong>{money(totals.discount)}</strong></div>
            <div className="flex justify-between"><span>إجمالي الضريبة</span><strong>{money(totals.tax)}</strong></div>
            <div className="mt-3 flex justify-between border-t pt-3 text-base text-primary"><span>الإجمالي النهائي</span><strong>{money(totals.grand)}</strong></div>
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
