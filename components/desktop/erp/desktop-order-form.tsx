"use client";

import { useMemo, useState, useTransition } from "react";
import { Loader2, Plus, ScanLine, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createDesktopPurchaseOrderAction,
  createDesktopSalesOrderAction,
} from "@/app/(desktop)/desktop/actions/erp-documents";
import type { DesktopItemOption } from "@/lib/desktop/erp-data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

type Partner = { id: string; code: string; nameAr: string };
type Warehouse = { id: string; code: string; nameAr: string };
type Mode = "purchase" | "sales";

type Line = {
  itemId: string;
  warehouseId: string;
  quantity: number;
  unitPrice: number;
  shippingPerUnit: number;
  discountPerUnit: number;
  discountAmount: number;
  taxAmount: string;
};

const selectClass = "h-10 w-full rounded-xl border border-input bg-background px-3 text-sm shadow-sm";
const money = (value: number) => value.toLocaleString("ar-EG-u-nu-latn", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const qty = (value: number) => value.toLocaleString("ar-EG-u-nu-latn", { maximumFractionDigits: 3 });
const today = () => new Date().toISOString().slice(0, 10);
const newLine = (warehouseId = ""): Line => ({
  itemId: "",
  warehouseId,
  quantity: 1,
  unitPrice: 0,
  shippingPerUnit: 0,
  discountPerUnit: 0,
  discountAmount: 0,
  taxAmount: "",
});

function normalize(value: string) {
  return value.trim().toLowerCase();
}

function lineTotal(mode: Mode, line: Line) {
  const tax = Number(line.taxAmount || 0);
  if (mode === "purchase") {
    return line.quantity * line.unitPrice + line.quantity * line.shippingPerUnit - line.quantity * line.discountPerUnit + tax;
  }
  return line.quantity * line.unitPrice - line.discountAmount + tax;
}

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
      .filter((item) =>
        [item.code, item.name, ...item.codes].some((code) => normalize(code).includes(q)),
      )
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

export function DesktopOrderForm({
  mode,
  organizationName,
  partners,
  warehouses,
  items,
}: {
  mode: Mode;
  organizationName: string;
  partners: Partner[];
  warehouses: Warehouse[];
  items: DesktopItemOption[];
}) {
  const [pending, startTransition] = useTransition();
  const [partnerId, setPartnerId] = useState(partners[0]?.id ?? "");
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id ?? "");
  const [orderDate, setOrderDate] = useState(today());
  const [notes, setNotes] = useState("");
  const [barcode, setBarcode] = useState("");
  const [lines, setLines] = useState<Line[]>([newLine(warehouses[0]?.id)]);

  const isPurchase = mode === "purchase";
  const title = isPurchase ? "أمر شراء جديد" : "أمر بيع جديد";
  const partnerLabel = isPurchase ? "المورد" : "العميل";
  const action = isPurchase ? createDesktopPurchaseOrderAction : createDesktopSalesOrderAction;

  const updateLine = (index: number, patch: Partial<Line>) =>
    setLines((current) => current.map((line, lineIndex) => (lineIndex === index ? { ...line, ...patch } : line)));
  const addLine = () => setLines((current) => [...current, newLine(warehouseId)]);
  const removeLine = (index: number) => setLines((current) => (current.length === 1 ? current : current.filter((_, i) => i !== index)));

  const pickItem = (index: number, item: DesktopItemOption) => {
    const stock = item.stock.find((entry) => entry.warehouseId === (isPurchase ? warehouseId : lines[index]?.warehouseId));
    const bestStock = item.stock.slice().sort((a, b) => b.quantity - a.quantity)[0];
    updateLine(index, {
      itemId: item.id,
      warehouseId: isPurchase ? warehouseId : (stock?.warehouseId ?? bestStock?.warehouseId ?? warehouses[0]?.id ?? ""),
      unitPrice: isPurchase ? (stock?.avgCost ?? bestStock?.avgCost ?? 0) : item.sellPrice,
    });
  };

  const scanBarcode = () => {
    const code = normalize(barcode);
    if (!code) return;
    const item = items.find((candidate) =>
      [candidate.code, ...candidate.codes].some((itemCode) => normalize(itemCode) === code),
    );
    if (!item) {
      toast.error(`كود غير معروف: ${barcode}`);
      return;
    }
    const existing = lines.findIndex((line) => line.itemId === item.id);
    if (existing >= 0) updateLine(existing, { quantity: lines[existing].quantity + 1 });
    else {
      const empty = lines.findIndex((line) => !line.itemId);
      if (empty >= 0) pickItem(empty, item);
      else setLines((current) => [...current, { ...newLine(warehouseId), itemId: item.id, unitPrice: isPurchase ? 0 : item.sellPrice }]);
    }
    setBarcode("");
  };

  const totals = useMemo(() => {
    const subtotal = lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
    const shipping = isPurchase ? lines.reduce((sum, line) => sum + line.quantity * line.shippingPerUnit, 0) : 0;
    const discount = isPurchase
      ? lines.reduce((sum, line) => sum + line.quantity * line.discountPerUnit, 0)
      : lines.reduce((sum, line) => sum + line.discountAmount, 0);
    const tax = lines.reduce((sum, line) => sum + Number(line.taxAmount || 0), 0);
    const quantity = lines.reduce((sum, line) => sum + line.quantity, 0);
    return { subtotal, shipping, discount, tax, quantity, grand: subtotal + shipping - discount + tax };
  }, [isPurchase, lines]);

  const submit = () => {
    if (!partnerId) return toast.error(`اختر ${partnerLabel}`);
    if (isPurchase && !warehouseId) return toast.error("اختر مستودع الاستلام");
    if (lines.some((line) => !line.itemId)) return toast.error("اختر الصنف في كل بند");
    if (!isPurchase && lines.some((line) => !line.warehouseId)) return toast.error("اختر المستودع لكل صنف");

    const payload = isPurchase
      ? {
          supplierId: partnerId,
          warehouseId,
          orderDate,
          notes,
          lines: lines.map((line) => ({
            itemId: line.itemId,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            shippingPerUnit: line.shippingPerUnit,
            discountPerUnit: line.discountPerUnit,
            taxAmount: Number(line.taxAmount || 0),
          })),
        }
      : {
          customerId: partnerId,
          orderDate,
          notes,
          lines: lines.map((line) => ({
            itemId: line.itemId,
            warehouseId: line.warehouseId,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            discountAmount: line.discountAmount,
            taxAmount: Number(line.taxAmount || 0),
          })),
        };

    startTransition(async () => {
      const result = await action(payload);
      if (!result.ok) toast.error(result.error ?? "تعذر حفظ المسودة");
    });
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-4">
          <div className="space-y-2">
            <Label>{partnerLabel}</Label>
            <select className={selectClass} value={partnerId} onChange={(event) => setPartnerId(event.target.value)}>
              {partners.map((partner) => (
                <option key={partner.id} value={partner.id}>
                  {partner.nameAr}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>الشركة</Label>
            <div className="flex h-10 items-center rounded-xl border bg-muted/40 px-3 text-sm font-medium">{organizationName}</div>
          </div>
          <div className="space-y-2">
            <Label>التاريخ</Label>
            <Input type="date" value={orderDate} onChange={(event) => setOrderDate(event.target.value)} />
          </div>
          {isPurchase ? (
            <div className="space-y-2">
              <Label>مستودع الاستلام</Label>
              <select
                className={selectClass}
                value={warehouseId}
                onChange={(event) => {
                  setWarehouseId(event.target.value);
                  setLines((current) => current.map((line) => ({ ...line, warehouseId: event.target.value })));
                }}
              >
                {warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.nameAr}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-2">
              <Label>المستودع الافتراضي</Label>
              <select className={selectClass} value={warehouseId} onChange={(event) => setWarehouseId(event.target.value)}>
                {warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.nameAr}
                  </option>
                ))}
              </select>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>الأصناف والباركود</CardTitle>
        </CardHeader>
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
                  {!isPurchase && <TableHead className="text-start">المكان (المستودع)</TableHead>}
                  <TableHead className="text-start">الكمية</TableHead>
                  <TableHead className="text-start">المتاح</TableHead>
                  <TableHead className="text-start">آخر سعر</TableHead>
                  <TableHead className="text-start">السعر</TableHead>
                  {isPurchase && <TableHead className="text-start">الشحن/قطعة</TableHead>}
                  <TableHead className="text-start">الخصم</TableHead>
                  <TableHead className="text-start">الضريبة</TableHead>
                  <TableHead className="text-start">الإجمالي</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {lines.map((line, index) => {
                  const item = items.find((candidate) => candidate.id === line.itemId);
                  const stock = item?.stock.find((entry) => entry.warehouseId === (isPurchase ? warehouseId : line.warehouseId));
                  const lastPrice = isPurchase ? (stock?.avgCost ?? 0) : (item?.sellPrice ?? 0);
                  return (
                    <TableRow key={index}>
                      <TableCell>
                        <ItemSearchCell items={items} line={line} onPick={(picked) => pickItem(index, picked)} />
                      </TableCell>
                      <TableCell className="font-mono text-xs">{item?.code ?? "-"}</TableCell>
                      <TableCell className="max-w-52 truncate text-xs text-muted-foreground">{item?.codes.join(" | ") || "-"}</TableCell>
                      {!isPurchase && (
                        <TableCell>
                          <select className={selectClass} value={line.warehouseId} onChange={(event) => updateLine(index, { warehouseId: event.target.value })}>
                            {warehouses.map((warehouse) => (
                              <option key={warehouse.id} value={warehouse.id}>
                                {warehouse.nameAr}
                              </option>
                            ))}
                          </select>
                        </TableCell>
                      )}
                      <TableCell><Input type="number" min="0.0001" step="0.01" value={line.quantity} onChange={(event) => updateLine(index, { quantity: Number(event.target.value) })} /></TableCell>
                      <TableCell className="tabular-nums">{stock ? qty(stock.quantity) : "0"}</TableCell>
                      <TableCell className="tabular-nums">{money(lastPrice)}</TableCell>
                      <TableCell><Input type="number" min="0" step="0.01" value={line.unitPrice} onChange={(event) => updateLine(index, { unitPrice: Number(event.target.value) })} /></TableCell>
                      {isPurchase && <TableCell><Input type="number" min="0" step="0.01" value={line.shippingPerUnit} onChange={(event) => updateLine(index, { shippingPerUnit: Number(event.target.value) })} /></TableCell>}
                      <TableCell>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={isPurchase ? line.discountPerUnit : line.discountAmount}
                          onChange={(event) => updateLine(index, isPurchase ? { discountPerUnit: Number(event.target.value) } : { discountAmount: Number(event.target.value) })}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          inputMode="decimal"
                          value={line.taxAmount}
                          onChange={(event) => updateLine(index, { taxAmount: event.target.value })}
                          placeholder="فارغة = شامل"
                        />
                      </TableCell>
                      <TableCell className="font-semibold tabular-nums">{money(lineTotal(mode, line))}</TableCell>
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
            <p className="text-xs text-muted-foreground">لو الضريبة فاضية، السعر يعتبر شامل الضريبة ولا يضاف مبلغ ضريبة منفصل.</p>
          </div>
          <div className="space-y-2 rounded-2xl border bg-muted/30 p-4 text-sm">
            <div className="flex justify-between"><span>إجمالي الكمية</span><strong>{qty(totals.quantity)}</strong></div>
            <div className="flex justify-between"><span>إجمالي الفلوس</span><strong>{money(totals.subtotal)}</strong></div>
            {isPurchase && <div className="flex justify-between"><span>إجمالي الشحن</span><strong>{money(totals.shipping)}</strong></div>}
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
