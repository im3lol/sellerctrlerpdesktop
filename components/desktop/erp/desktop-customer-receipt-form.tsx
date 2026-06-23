"use client";

import { useMemo, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createDesktopCustomerReceiptAction } from "@/app/(desktop)/desktop/actions/erp-documents";
import type { DesktopCustomerReceiptDraftInvoice } from "@/lib/desktop/erp-data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const selectClass = "h-10 w-full rounded-xl border border-input bg-background px-3 text-sm shadow-sm";
const today = () => new Date().toISOString().slice(0, 10);
const money = (value: number) => value.toLocaleString("ar-EG-u-nu-latn", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function DesktopCustomerReceiptForm({ invoices }: { invoices: DesktopCustomerReceiptDraftInvoice[] }) {
  const [pending, startTransition] = useTransition();
  const [salesInvoiceId, setSalesInvoiceId] = useState(invoices[0]?.id ?? "");
  const selectedInvoice = useMemo(
    () => invoices.find((invoice) => invoice.id === salesInvoiceId) ?? invoices[0],
    [invoices, salesInvoiceId],
  );
  const [receiptDate, setReceiptDate] = useState(today());
  const [method, setMethod] = useState<"CASH" | "BANK" | "CARD" | "WALLET" | "OTHER">("CASH");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [amount, setAmount] = useState(invoices[0]?.remainingAmount ?? 0);

  const changeInvoice = (invoiceId: string) => {
    const invoice = invoices.find((candidate) => candidate.id === invoiceId);
    setSalesInvoiceId(invoiceId);
    setAmount(invoice?.remainingAmount ?? 0);
  };

  const submit = () => {
    if (!selectedInvoice) return toast.error("لا توجد فاتورة بيع مؤكدة غير محصلة");
    if (amount <= 0) return toast.error("أدخل مبلغ تحصيل أكبر من صفر");
    if (amount > selectedInvoice.remainingAmount) return toast.error("لا يمكن تحصيل مبلغ أكبر من المتبقي");
    startTransition(async () => {
      const result = await createDesktopCustomerReceiptAction({
        salesInvoiceId: selectedInvoice.id,
        receiptDate,
        method,
        reference,
        notes,
        amount,
      });
      if (!result.ok) toast.error(result.error ?? "تعذر حفظ سند التحصيل");
    });
  };

  if (!invoices.length) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-muted-foreground">
          لا توجد فواتير بيع مؤكدة وغير محصلة. أكد فاتورة بيع أولا ثم ارجع هنا.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>بيانات سند تحصيل العميل</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-4">
          <div className="space-y-2">
            <Label>فاتورة البيع</Label>
            <select className={selectClass} value={salesInvoiceId} onChange={(event) => changeInvoice(event.target.value)}>
              {invoices.map((invoice) => (
                <option key={invoice.id} value={invoice.id}>{invoice.number}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>العميل</Label>
            <div className="flex h-10 items-center rounded-xl border bg-muted/40 px-3 text-sm font-medium">{selectedInvoice?.customerName}</div>
          </div>
          <div className="space-y-2">
            <Label>تاريخ التحصيل</Label>
            <Input type="date" value={receiptDate} onChange={(event) => setReceiptDate(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>طريقة التحصيل</Label>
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
              <Label>مرجع التحصيل</Label>
              <Input value={reference} onChange={(event) => setReference(event.target.value)} placeholder="رقم تحويل/إيصال/شيك..." />
            </div>
            <div className="space-y-2">
              <Label>المبلغ</Label>
              <Input type="number" min="0" max={selectedInvoice?.remainingAmount ?? 0} step="0.01" value={amount} onChange={(event) => setAmount(Number(event.target.value))} />
            </div>
            <div className="space-y-2 lg:col-span-2">
              <Label>ملاحظات</Label>
              <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="اختياري" />
              <p className="text-xs text-muted-foreground">الحفظ ينشئ مسودة فقط. عند التأكيد يتم تحديث حالة تحصيل الفاتورة إلى جزئي أو مدفوع.</p>
            </div>
          </div>
          <div className="space-y-2 rounded-2xl border bg-muted/30 p-4 text-sm">
            <div className="flex justify-between"><span>إجمالي الفاتورة</span><strong>{money(selectedInvoice?.grandTotal ?? 0)}</strong></div>
            <div className="flex justify-between"><span>محصل سابقا</span><strong>{money(selectedInvoice?.receivedAmount ?? 0)}</strong></div>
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
