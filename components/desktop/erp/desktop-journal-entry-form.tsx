"use client";

import { useMemo, useState, useTransition } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createDesktopJournalEntryAction } from "@/app/(desktop)/desktop/actions/erp-documents";
import type { DesktopAccountOption } from "@/lib/desktop/erp-data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

type Line = { accountId: string; description: string; debit: number; credit: number };

const selectClass = "h-10 w-full rounded-xl border border-input bg-background px-3 text-sm shadow-sm";
const today = () => new Date().toISOString().slice(0, 10);
const money = (value: number) => value.toLocaleString("ar-EG-u-nu-latn", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const newLine = (accountId = ""): Line => ({ accountId, description: "", debit: 0, credit: 0 });

export function DesktopJournalEntryForm({ accounts }: { accounts: DesktopAccountOption[] }) {
  const [pending, startTransition] = useTransition();
  const [entryDate, setEntryDate] = useState(today());
  const [memo, setMemo] = useState("");
  const [lines, setLines] = useState<Line[]>([
    newLine(accounts[0]?.id ?? ""),
    newLine(accounts[1]?.id ?? accounts[0]?.id ?? ""),
  ]);

  const updateLine = (index: number, patch: Partial<Line>) =>
    setLines((current) => current.map((line, lineIndex) => (lineIndex === index ? { ...line, ...patch } : line)));
  const addLine = () => setLines((current) => [...current, newLine(accounts[0]?.id ?? "")]);
  const removeLine = (index: number) => setLines((current) => (current.length <= 2 ? current : current.filter((_, lineIndex) => lineIndex !== index)));

  const totals = useMemo(() => {
    const debit = lines.reduce((sum, line) => sum + Number(line.debit || 0), 0);
    const credit = lines.reduce((sum, line) => sum + Number(line.credit || 0), 0);
    return { debit, credit, diff: debit - credit };
  }, [lines]);

  const submit = () => {
    if (!accounts.length) return toast.error("لا توجد حسابات متاحة");
    if (lines.some((line) => !line.accountId)) return toast.error("اختر الحساب في كل سطر");
    if (lines.some((line) => line.debit > 0 && line.credit > 0)) return toast.error("السطر لا يمكن أن يحتوي مدين ودائن معاً");
    if (lines.some((line) => line.debit <= 0 && line.credit <= 0)) return toast.error("كل سطر يجب أن يحتوي قيمة مدين أو دائن");
    if (Math.round(totals.debit * 100) !== Math.round(totals.credit * 100)) return toast.error("القيد غير متوازن: المدين يجب أن يساوي الدائن");
    startTransition(async () => {
      const result = await createDesktopJournalEntryAction({ entryDate, memo, lines });
      if (!result.ok) toast.error(result.error ?? "تعذر حفظ قيد اليومية");
    });
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader><CardTitle>بيانات القيد</CardTitle></CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-2">
            <Label>تاريخ القيد</Label>
            <Input type="date" value={entryDate} onChange={(event) => setEntryDate(event.target.value)} />
          </div>
          <div className="space-y-2 lg:col-span-2">
            <Label>البيان</Label>
            <Textarea value={memo} onChange={(event) => setMemo(event.target.value)} placeholder="مثال: تسوية افتتاحية أو مصروف نقدي" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>بنود القيد</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="overflow-x-auto rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-64 text-start">الحساب</TableHead>
                  <TableHead className="min-w-56 text-start">الوصف</TableHead>
                  <TableHead className="text-start">مدين</TableHead>
                  <TableHead className="text-start">دائن</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {lines.map((line, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      <select className={selectClass} value={line.accountId} onChange={(event) => updateLine(index, { accountId: event.target.value })}>
                        {accounts.map((account) => (
                          <option key={account.id} value={account.id}>{account.code} - {account.nameAr}</option>
                        ))}
                      </select>
                    </TableCell>
                    <TableCell>
                      <Input value={line.description} onChange={(event) => updateLine(index, { description: event.target.value })} placeholder="اختياري" />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={line.debit}
                        onChange={(event) => updateLine(index, { debit: Number(event.target.value), credit: Number(event.target.value) > 0 ? 0 : line.credit })}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={line.credit}
                        onChange={(event) => updateLine(index, { credit: Number(event.target.value), debit: Number(event.target.value) > 0 ? 0 : line.debit })}
                      />
                    </TableCell>
                    <TableCell>
                      <Button type="button" variant="ghost" size="icon" onClick={() => removeLine(index)} disabled={lines.length <= 2}>
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Button type="button" variant="outline" onClick={addLine}><Plus className="size-4" /> إضافة سطر</Button>
          <div className="grid gap-3 rounded-2xl border bg-muted/30 p-4 text-sm md:grid-cols-3">
            <div className="flex justify-between"><span>إجمالي المدين</span><strong>{money(totals.debit)}</strong></div>
            <div className="flex justify-between"><span>إجمالي الدائن</span><strong>{money(totals.credit)}</strong></div>
            <div className={`flex justify-between ${totals.diff === 0 ? "text-emerald-600" : "text-destructive"}`}><span>الفرق</span><strong>{money(totals.diff)}</strong></div>
          </div>
          <div className="flex justify-end">
            <Button onClick={submit} disabled={pending}>
              {pending && <Loader2 className="size-4 animate-spin" />}
              حفظ كمسودة
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
