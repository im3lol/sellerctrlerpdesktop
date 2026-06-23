"use client";

import { useMemo, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createDesktopSupplierPaymentAction } from "@/app/(desktop)/desktop/actions/erp-documents";
import type { DesktopSupplierPaymentDraftInvoice } from "@/lib/desktop/erp-data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const selectClass = "h-10 w-full rounded-xl border border-input bg-background px-3 text-sm shadow-sm";
const today = () => new Date().toISOString().slice(0, 10);
const money = (value: number) => value.toLocaleString("ar-EG-u-nu-latn", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function DesktopSupplierPaymentForm({ invoices }: { invoices: DesktopSupplierPaymentDraftInvoice[] }) {
  const [pending, startTransition] = useTransition();
  const [purchaseInvoiceId, setPurchaseInvoiceId] = useState(invoices[0]?.id ?? "");
  const selectedInvoice = useMemo(
    () => invoices.find((invoice) => invoice.id === purchaseInvoiceId) ?? invoices[0],
    [invoices, purchaseInvoiceId],
  );
  const [paymentDate, setPaymentDate] = useState(today());
  const [method, setMethod] = useState<"CASH" | "BANK" | "CARD" | "WALLET" | "OTHER">("CASH");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [amount, setAmount] = useState(invoices[0]?.remainingAmount ?? 0);

  const changeInvoice = (invoiceId: string) => {
    const invoice = invoices.find((candidate) => candidate.id === invoiceId);
    setPurchaseInvoiceId(invoiceId);
    setAmount(invoice?.remainingAmount ?? 0);
  };

  const submit = () => {
    if (!selectedInvoice) return toast.error("لا توجد فاتورة مؤكدة غير مدفوعة");
    if (amount <= 0) return toast.error("أدخل مبلغ دفع أكبر من صفر");
    if (amount > selectedInvoice.remainingAmount) return toast.error("لا يمكن دفع مبلغ أكبر من المتبقي");
    startTransition(async () => {
      const result = await createDesktopSupplierPaymentAction({
        purchaseInvoiceId: selectedInvoice.id,
        paymentDate,
        method,
        reference,
        notes,
        amount,
      });
      if (!result.ok) toast.error(result.error ?? "تعذر حفظ سند الدفع");
    });
  };

  if (!invoices.length) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-muted-foreground">
          لا توجد فواتير شراء مؤكدة وغير مدفوعة. أكد فاتورة شراء أولًا ثم ارجع هنا.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>بيانات سند دفع المورد</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-4">
          <div className="space-y-2">
            <Label>فاتورة الشراء</Label>
            <select className={selectClass} value={purchaseInvoiceId} onChange={(event) => changeInvoice(event.target.value)}>
              {invoices.map((invoice) => (
                <option key={invoice.id} value={invoice.id}>{invoice.number}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>المورد</Label>
            <div className="flex h-10 items-center rounded-xl border bg-muted/40 px-3 text-sm font-medium">{selectedInvoice?.supplierName}</div>
          </div>
          <div className="space-y-2">
            <Label>تاريخ الدفع</Label>
            <Input type="date" value={paymentDate} onChange={(event) => setPaymentDate(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>طريقة الدفع</Label>
            <select className={selectClass} value={method} onChange={(event) => setMethod(event.target.value as typeof method)}>
              <option value="CASH">نقدي</option>
              <option value="BANK">تحويل بنكي</option>
              <option value="CARD">بطاقة</option>
              <option value="WALLET">محفظة</option>
              <option value="OTHER">أخرى</option>
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="grid gap-5 pt-6 lg:grid-cols-[1fr_320px]">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <Label>مرجع الدفع</Label>
              <Input value={reference} onChange={(event) => setReference(event.target.value)} placeholder="رقم تحويل/شيك/إيصال..." />
            </div>
            <div className="space-y-2">
              <Label>المبلغ</Label>
              <Input type="number" min="0" max={selectedInvoice?.remainingAmount ?? 0} step="0.01" value={amount} onChange={(event) => setAmount(Number(event.target.value))} />
            </div>
            <div className="space-y-2 lg:col-span-2">
              <Label>ملاحظات</Label>
              <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="اختياري" />
              <p className="text-xs text-muted-foreground">الحفظ ينشئ مسودة فقط. عند التأكيد يتم تحديث حالة دفع الفاتورة إلى جزئي أو مدفوع.</p>
            </div>
          </div>
          <div className="space-y-2 rounded-2xl border bg-muted/30 p-4 text-sm">
            <div className="flex justify-between"><span>إجمالي الفاتورة</span><strong>{money(selectedInvoice?.grandTotal ?? 0)}</strong></div>
            <div className="flex justify-between"><span>مدفوع سابقًا</span><strong>{money(selectedInvoice?.paidAmount ?? 0)}</strong></div>
            <div className="flex justify-between"><span>المتبقي</span><strong>{money(selectedInvoice?.remainingAmount ?? 0)}</strong></div>
            <div className="mt-3 flex justify-between border-t pt-3 text-base text-primary"><span>مبلغ السند</span><strong>{money(amount || 0)}</strong></div>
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
