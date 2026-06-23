"use client";

import { useMemo, useState, useTransition } from "react";
import { Loader2, Plus, ScanLine, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createDesktopStockTransferAction } from "@/app/(desktop)/desktop/actions/erp-documents";
import type { DesktopItemOption } from "@/lib/desktop/erp-data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

type Warehouse = { id: string; code: string; nameAr: string };
type Line = { itemId: string; fromWarehouseId: string; toWarehouseId: string; quantity: number };

const selectClass = "h-10 w-full rounded-xl border border-input bg-background px-3 text-sm shadow-sm";
const today = () => new Date().toISOString().slice(0, 10);
const qty = (value: number) => value.toLocaleString("ar-EG-u-nu-latn", { maximumFractionDigits: 3 });
const money = (value: number) => value.toLocaleString("ar-EG-u-nu-latn", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const normalize = (value: string) => value.trim().toLowerCase();
const newLine = (fromWarehouseId = "", toWarehouseId = ""): Line => ({ itemId: "", fromWarehouseId, toWarehouseId, quantity: 1 });

function ItemSearchCell({
  items,
  line,
  onPick,
}: {
  items: DesktopItemOption[];
  line: Line;
  onPick: (item: DesktopItemOption) => void;
}) {
  const selected = items.find((item) => item.id === line.itemId);
  const [query, setQuery] = useState(selected ? `${selected.code} - ${selected.name}` : "");
  const [open, setOpen] = useState(false);
  const results = useMemo(() => {
    const q = normalize(query);
    if (!q) return items.slice(0, 8);
    return items
      .filter((item) => [item.code, item.name, ...item.codes].some((code) => normalize(code).includes(q)))
      .slice(0, 8);
  }, [items, query]);

  return (
    <div className="relative min-w-72">
      <Input
        value={query}
        placeholder="ابحث بالاسم أو الكود أو الباركود..."
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
      />
      {open && (
        <div className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-xl border bg-popover p-1 shadow-lg">
          {results.map((item) => (
            <button
              type="button"
              key={item.id}
              className="w-full rounded-lg px-3 py-2 text-start hover:bg-accent"
              onMouseDown={(event) => {
                event.preventDefault();
                onPick(item);
                setQuery(`${item.code} - ${item.name}`);
                setOpen(false);
              }}
            >
              <div className="font-medium">{item.name}</div>
              <div className="text-xs text-muted-foreground">
                {item.code}
                {item.codes.length ? ` | ${item.codes.join(" | ")}` : ""}
              </div>
            </button>
          ))}
          {!results.length && <div className="px-3 py-2 text-sm text-muted-foreground">لا توجد نتائج</div>}
        </div>
      )}
    </div>
  );
}

export function DesktopStockTransferForm({
  organizationName,
  warehouses,
  items,
}: {
  organizationName: string;
  warehouses: Warehouse[];
  items: DesktopItemOption[];
}) {
  const [pending, startTransition] = useTransition();
  const [transferDate, setTransferDate] = useState(today());
  const [notes, setNotes] = useState("");
  const [barcode, setBarcode] = useState("");
  const [defaultFromWarehouseId, setDefaultFromWarehouseId] = useState(warehouses[0]?.id ?? "");
  const [defaultToWarehouseId, setDefaultToWarehouseId] = useState(warehouses[1]?.id ?? warehouses[0]?.id ?? "");
  const [lines, setLines] = useState<Line[]>([newLine(warehouses[0]?.id, warehouses[1]?.id ?? "")]);

  const updateLine = (index: number, patch: Partial<Line>) =>
    setLines((current) => current.map((line, lineIndex) => (lineIndex === index ? { ...line, ...patch } : line)));
  const addLine = () => setLines((current) => [...current, newLine(defaultFromWarehouseId, defaultToWarehouseId)]);
  const removeLine = (index: number) => setLines((current) => (current.length === 1 ? current : current.filter((_, lineIndex) => lineIndex !== index)));

  const pickItem = (index: number, item: DesktopItemOption) => {
    const bestStock = item.stock.slice().sort((a, b) => b.quantity - a.quantity)[0];
    updateLine(index, {
      itemId: item.id,
      fromWarehouseId: lines[index]?.fromWarehouseId || bestStock?.warehouseId || defaultFromWarehouseId,
      toWarehouseId: lines[index]?.toWarehouseId || defaultToWarehouseId,
    });
  };

  const scanBarcode = () => {
    const code = normalize(barcode);
    if (!code) return;
    const item = items.find((candidate) => [candidate.code, ...candidate.codes].some((itemCode) => normalize(itemCode) === code));
    if (!item) {
      toast.error(`كود غير معروف: ${barcode}`);
      return;
    }
    const existing = lines.findIndex((line) => line.itemId === item.id && line.fromWarehouseId === defaultFromWarehouseId && line.toWarehouseId === defaultToWarehouseId);
    if (existing >= 0) updateLine(existing, { quantity: lines[existing].quantity + 1 });
    else {
      const empty = lines.findIndex((line) => !line.itemId);
      if (empty >= 0) pickItem(empty, item);
      else setLines((current) => [...current, { ...newLine(defaultFromWarehouseId, defaultToWarehouseId), itemId: item.id }]);
    }
    setBarcode("");
  };

  const totals = useMemo(() => {
    const totalQuantity = lines.reduce((sum, line) => sum + line.quantity, 0);
    const totalValue = lines.reduce((sum, line) => {
      const item = items.find((candidate) => candidate.id === line.itemId);
      const sourceStock = item?.stock.find((stock) => stock.warehouseId === line.fromWarehouseId);
      return sum + line.quantity * (sourceStock?.avgCost ?? 0);
    }, 0);
    return { totalQuantity, totalValue };
  }, [items, lines]);

  const submit = () => {
    if (warehouses.length < 2) return toast.error("يلزم وجود مستودعين على الأقل للتحويل");
    if (lines.some((line) => !line.itemId)) return toast.error("اختر الصنف في كل بند");
    if (lines.some((line) => !line.fromWarehouseId || !line.toWarehouseId)) return toast.error("اختر مستودع المصدر والوجهة لكل بند");
    if (lines.some((line) => line.fromWarehouseId === line.toWarehouseId)) return toast.error("المصدر والوجهة لا يمكن أن يكونا نفس المستودع");
    if (lines.some((line) => line.quantity <= 0)) return toast.error("الكمية يجب أن تكون أكبر من صفر");

    startTransition(async () => {
      const result = await createDesktopStockTransferAction({
        transferDate,
        notes,
        lines: lines.map((line) => ({
          itemId: line.itemId,
          fromWarehouseId: line.fromWarehouseId,
          toWarehouseId: line.toWarehouseId,
          quantity: line.quantity,
        })),
      });
      if (!result.ok) toast.error(result.error ?? "تعذر حفظ التحويل المخزني");
    });
  };

  if (warehouses.length < 2) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-muted-foreground">
          يلزم وجود مستودعين على الأقل قبل إنشاء تحويل مخزني.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader><CardTitle>بيانات التحويل</CardTitle></CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-4">
          <div className="space-y-2">
            <Label>الشركة</Label>
            <div className="flex h-10 items-center rounded-xl border bg-muted/40 px-3 text-sm font-medium">{organizationName}</div>
          </div>
          <div className="space-y-2">
            <Label>تاريخ التحويل</Label>
            <Input type="date" value={transferDate} onChange={(event) => setTransferDate(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>المصدر الافتراضي</Label>
            <select className={selectClass} value={defaultFromWarehouseId} onChange={(event) => setDefaultFromWarehouseId(event.target.value)}>
              {warehouses.map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.nameAr}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <Label>الوجهة الافتراضية</Label>
            <select className={selectClass} value={defaultToWarehouseId} onChange={(event) => setDefaultToWarehouseId(event.target.value)}>
              {warehouses.map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.nameAr}</option>)}
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>الأصناف والباركود</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="relative max-w-xl">
            <ScanLine className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={barcode}
              onChange={(event) => setBarcode(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  scanBarcode();
                }
              }}
              placeholder="Barcode scan ثم Enter"
              className="ps-9"
            />
          </div>
          <div className="overflow-x-auto rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-72 text-start">الصنف</TableHead>
                  <TableHead className="text-start">الكود الداخلي</TableHead>
                  <TableHead className="text-start">كل الأكواد</TableHead>
                  <TableHead className="text-start">من مستودع</TableHead>
                  <TableHead className="text-start">إلى مستودع</TableHead>
                  <TableHead className="text-start">الكمية</TableHead>
                  <TableHead className="text-start">المتاح في المصدر</TableHead>
                  <TableHead className="text-start">متوسط التكلفة</TableHead>
                  <TableHead className="text-start">قيمة الحركة</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {lines.map((line, index) => {
                  const item = items.find((candidate) => candidate.id === line.itemId);
                  const sourceStock = item?.stock.find((stock) => stock.warehouseId === line.fromWarehouseId);
                  return (
                    <TableRow key={index}>
                      <TableCell><ItemSearchCell items={items} line={line} onPick={(picked) => pickItem(index, picked)} /></TableCell>
                      <TableCell className="font-mono text-xs">{item?.code ?? "-"}</TableCell>
                      <TableCell className="max-w-52 truncate text-xs text-muted-foreground">{item?.codes.join(" | ") || "-"}</TableCell>
                      <TableCell>
                        <select className={selectClass} value={line.fromWarehouseId} onChange={(event) => updateLine(index, { fromWarehouseId: event.target.value })}>
                          {warehouses.map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.nameAr}</option>)}
                        </select>
                      </TableCell>
                      <TableCell>
                        <select className={selectClass} value={line.toWarehouseId} onChange={(event) => updateLine(index, { toWarehouseId: event.target.value })}>
                          {warehouses.map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.nameAr}</option>)}
                        </select>
                      </TableCell>
                      <TableCell><Input type="number" min="0.0001" step="0.01" value={line.quantity} onChange={(event) => updateLine(index, { quantity: Number(event.target.value) })} /></TableCell>
                      <TableCell>{qty(sourceStock?.quantity ?? 0)}</TableCell>
                      <TableCell>{money(sourceStock?.avgCost ?? 0)}</TableCell>
                      <TableCell className="font-semibold">{money(line.quantity * (sourceStock?.avgCost ?? 0))}</TableCell>
                      <TableCell>
                        <Button type="button" variant="ghost" size="icon" onClick={() => removeLine(index)} aria-label="حذف">
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <Button type="button" variant="outline" onClick={addLine}>
            <Plus className="size-4" />
            إضافة بند
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="grid gap-5 pt-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-2">
            <Label>ملاحظات</Label>
            <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="اختياري" />
            <p className="text-xs text-muted-foreground">الحفظ ينشئ مسودة فقط. حركة المخزون تحصل عند التأكيد.</p>
          </div>
          <div className="space-y-2 rounded-2xl border bg-muted/30 p-4 text-sm">
            <div className="flex justify-between"><span>إجمالي الكمية</span><strong>{qty(totals.totalQuantity)}</strong></div>
            <div className="flex justify-between"><span>قيمة الحركة</span><strong>{money(totals.totalValue)}</strong></div>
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
