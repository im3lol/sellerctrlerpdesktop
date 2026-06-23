"use client";

import { useMemo, useState, useTransition } from "react";
import { Loader2, Plus, ScanLine, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createDesktopStockAdjustmentAction } from "@/app/(desktop)/desktop/actions/erp-documents";
import type { DesktopItemOption } from "@/lib/desktop/erp-data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

type Warehouse = { id: string; code: string; nameAr: string };
type Line = { itemId: string; warehouseId: string; mode: "set" | "delta"; value: number; unitCost: number };

const selectClass = "h-10 w-full rounded-xl border border-input bg-background px-3 text-sm shadow-sm";
const today = () => new Date().toISOString().slice(0, 10);
const qty = (value: number) => value.toLocaleString("ar-EG-u-nu-latn", { maximumFractionDigits: 3 });
const money = (value: number) => value.toLocaleString("ar-EG-u-nu-latn", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const normalize = (value: string) => value.trim().toLowerCase();
const newLine = (warehouseId = ""): Line => ({ itemId: "", warehouseId, mode: "set", value: 0, unitCost: 0 });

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
    return items.filter((item) => [item.code, item.name, ...item.codes].some((code) => normalize(code).includes(q))).slice(0, 8);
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
              <div className="text-xs text-muted-foreground">{item.code}{item.codes.length ? ` | ${item.codes.join(" | ")}` : ""}</div>
            </button>
          ))}
          {!results.length && <div className="px-3 py-2 text-sm text-muted-foreground">لا توجد نتائج</div>}
        </div>
      )}
    </div>
  );
}

export function DesktopStockAdjustmentForm({
  organizationName,
  warehouses,
  items,
}: {
  organizationName: string;
  warehouses: Warehouse[];
  items: DesktopItemOption[];
}) {
  const [pending, startTransition] = useTransition();
  const [adjustmentDate, setAdjustmentDate] = useState(today());
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [barcode, setBarcode] = useState("");
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id ?? "");
  const [lines, setLines] = useState<Line[]>([newLine(warehouses[0]?.id)]);

  const updateLine = (index: number, patch: Partial<Line>) =>
    setLines((current) => current.map((line, lineIndex) => (lineIndex === index ? { ...line, ...patch } : line)));
  const addLine = () => setLines((current) => [...current, newLine(warehouseId)]);
  const removeLine = (index: number) => setLines((current) => (current.length === 1 ? current : current.filter((_, lineIndex) => lineIndex !== index)));

  const pickItem = (index: number, item: DesktopItemOption) => {
    const stock = item.stock.find((entry) => entry.warehouseId === (lines[index]?.warehouseId || warehouseId));
    const bestStock = item.stock.slice().sort((a, b) => b.quantity - a.quantity)[0];
    const selectedWarehouse = stock?.warehouseId ?? bestStock?.warehouseId ?? warehouseId;
    updateLine(index, {
      itemId: item.id,
      warehouseId: selectedWarehouse,
      value: stock?.quantity ?? bestStock?.quantity ?? 0,
      unitCost: stock?.avgCost ?? bestStock?.avgCost ?? 0,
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
    const empty = lines.findIndex((line) => !line.itemId);
    if (empty >= 0) pickItem(empty, item);
    else {
      const bestStock = item.stock.slice().sort((a, b) => b.quantity - a.quantity)[0];
      setLines((current) => [...current, { itemId: item.id, warehouseId: bestStock?.warehouseId ?? warehouseId, mode: "set", value: bestStock?.quantity ?? 0, unitCost: bestStock?.avgCost ?? 0 }]);
    }
    setBarcode("");
  };

  const enrichedLines = useMemo(() => lines.map((line) => {
    const item = items.find((candidate) => candidate.id === line.itemId);
    const stock = item?.stock.find((entry) => entry.warehouseId === line.warehouseId);
    const available = stock?.quantity ?? 0;
    const delta = line.mode === "set" ? line.value - available : line.value;
    const cost = line.unitCost || stock?.avgCost || 0;
    return { line, item, available, delta, cost, value: Math.abs(delta) * cost };
  }), [items, lines]);

  const totals = useMemo(() => ({
    value: enrichedLines.reduce((sum, entry) => sum + entry.value, 0),
    positive: enrichedLines.filter((entry) => entry.delta > 0).length,
    negative: enrichedLines.filter((entry) => entry.delta < 0).length,
  }), [enrichedLines]);

  const submit = () => {
    if (!reason.trim()) return toast.error("أدخل سبب التسوية");
    if (lines.some((line) => !line.itemId)) return toast.error("اختر الصنف في كل بند");
    if (lines.some((line) => !line.warehouseId)) return toast.error("اختر المستودع لكل بند");
    if (!enrichedLines.some((entry) => entry.delta !== 0)) return toast.error("لا يوجد فرق لتسويته");
    if (enrichedLines.some((entry) => entry.delta < 0 && Math.abs(entry.delta) > entry.available)) return toast.error("لا يمكن إنقاص أكثر من المتاح");

    startTransition(async () => {
      const result = await createDesktopStockAdjustmentAction({
        adjustmentDate,
        reason,
        notes,
        lines: lines.map((line) => ({
          itemId: line.itemId,
          warehouseId: line.warehouseId,
          mode: line.mode,
          value: line.value,
          unitCost: line.unitCost,
        })),
      });
      if (!result.ok) toast.error(result.error ?? "تعذر حفظ تسوية المخزون");
    });
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader><CardTitle>بيانات التسوية</CardTitle></CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-4">
          <div className="space-y-2">
            <Label>الشركة</Label>
            <div className="flex h-10 items-center rounded-xl border bg-muted/40 px-3 text-sm font-medium">{organizationName}</div>
          </div>
          <div className="space-y-2">
            <Label>تاريخ التسوية</Label>
            <Input type="date" value={adjustmentDate} onChange={(event) => setAdjustmentDate(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>المستودع الافتراضي</Label>
            <select className={selectClass} value={warehouseId} onChange={(event) => setWarehouseId(event.target.value)}>
              {warehouses.map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.nameAr}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <Label>سبب التسوية</Label>
            <Input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="جرد / تالف / فاقد / تصحيح" />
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
                  <TableHead className="text-start">الكود</TableHead>
                  <TableHead className="text-start">المستودع</TableHead>
                  <TableHead className="text-start">الوضع</TableHead>
                  <TableHead className="text-start">القيمة المدخلة</TableHead>
                  <TableHead className="text-start">المتاح</TableHead>
                  <TableHead className="text-start">الفرق</TableHead>
                  <TableHead className="text-start">التكلفة</TableHead>
                  <TableHead className="text-start">قيمة التسوية</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {enrichedLines.map(({ line, item, available, delta, cost, value }, index) => (
                  <TableRow key={index}>
                    <TableCell><ItemSearchCell items={items} line={line} onPick={(picked) => pickItem(index, picked)} /></TableCell>
                    <TableCell className="font-mono text-xs">{item?.code ?? "-"}</TableCell>
                    <TableCell>
                      <select className={selectClass} value={line.warehouseId} onChange={(event) => updateLine(index, { warehouseId: event.target.value })}>
                        {warehouses.map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.nameAr}</option>)}
                      </select>
                    </TableCell>
                    <TableCell>
                      <select className={selectClass} value={line.mode} onChange={(event) => updateLine(index, { mode: event.target.value as "set" | "delta" })}>
                        <option value="set">تعيين الرصيد</option>
                        <option value="delta">فرق +/-</option>
                      </select>
                    </TableCell>
                    <TableCell><Input type="number" step="0.01" value={line.value} onChange={(event) => updateLine(index, { value: Number(event.target.value) })} /></TableCell>
                    <TableCell>{qty(available)}</TableCell>
                    <TableCell className={delta < 0 ? "text-destructive" : "text-primary"}>{qty(delta)}</TableCell>
                    <TableCell><Input type="number" min="0" step="0.01" value={line.unitCost || cost} onChange={(event) => updateLine(index, { unitCost: Number(event.target.value) })} /></TableCell>
                    <TableCell className="font-semibold">{money(value)}</TableCell>
                    <TableCell>
                      <Button type="button" variant="ghost" size="icon" onClick={() => removeLine(index)} aria-label="حذف">
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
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
            <p className="text-xs text-muted-foreground">الحفظ ينشئ مسودة فقط. تحديث الرصيد وحركة دفتر المخزون يحصل عند التأكيد.</p>
          </div>
          <div className="space-y-2 rounded-2xl border bg-muted/30 p-4 text-sm">
            <div className="flex justify-between"><span>بنود زيادة</span><strong>{totals.positive}</strong></div>
            <div className="flex justify-between"><span>بنود نقص</span><strong>{totals.negative}</strong></div>
            <div className="mt-3 flex justify-between border-t pt-3"><span>قيمة التسوية</span><strong>{money(totals.value)}</strong></div>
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
