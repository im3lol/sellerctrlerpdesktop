"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createDesktopItemAction, updateDesktopItemAction } from "@/app/(desktop)/desktop/actions/erp-documents";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = {
  mode: "create" | "edit";
  initial?: {
    id: string;
    code: string;
    nameAr?: string | null;
    nameEn?: string | null;
    sellPrice: number;
    minStock: number;
    maxStock?: number | null;
    description?: string | null;
    codes?: { code: string }[];
  };
};

export function DesktopItemForm({ mode, initial }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [code, setCode] = useState(initial?.code ?? "");
  const [nameAr, setNameAr] = useState(initial?.nameAr ?? "");
  const [nameEn, setNameEn] = useState(initial?.nameEn ?? "");
  const [sellPrice, setSellPrice] = useState(String(initial?.sellPrice ?? "0"));
  const [minStock, setMinStock] = useState(String(initial?.minStock ?? "0"));
  const [maxStock, setMaxStock] = useState(initial?.maxStock != null ? String(initial.maxStock) : "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [barcodes, setBarcodes] = useState<string[]>(initial?.codes?.map((c) => c.code) ?? [""]);

  const addBarcode = () => setBarcodes((prev) => [...prev, ""]);
  const removeBarcode = (i: number) => setBarcodes((prev) => prev.filter((_, j) => j !== i));
  const setBarcode = (i: number, val: string) => setBarcodes((prev) => prev.map((v, j) => (j === i ? val : v)));

  const submit = () => {
    if (!code.trim()) return toast.error("أدخل كود الصنف");
    if (!nameAr.trim()) return toast.error("أدخل اسم الصنف بالعربي");
    startTransition(async () => {
      const data = {
        code: code.trim(),
        nameAr: nameAr.trim(),
        nameEn: nameEn.trim(),
        sellPrice: Number(sellPrice) || 0,
        minStock: Number(minStock) || 0,
        maxStock: maxStock.trim() ? Number(maxStock) : undefined,
        description: description.trim(),
        barcodes: barcodes.filter((b) => b.trim()),
      };
      const result = mode === "edit" && initial
        ? await updateDesktopItemAction({ ...data, id: initial.id })
        : await createDesktopItemAction(data);
      if (result.ok) {
        toast.success(mode === "edit" ? "تم تعديل الصنف" : "تم إنشاء الصنف");
        router.push("/desktop/erp/inventory/items");
        router.refresh();
      } else {
        toast.error(result.error ?? "تعذر الحفظ");
      }
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle>البيانات الأساسية</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>الكود *</Label>
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="مثال: ITEM001" disabled={mode === "edit"} />
          </div>
          <div className="space-y-2">
            <Label>سعر البيع</Label>
            <Input type="number" min="0" step="0.01" value={sellPrice} onChange={(e) => setSellPrice(e.target.value)} dir="ltr" />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>الاسم بالعربي *</Label>
            <Input value={nameAr} onChange={(e) => setNameAr(e.target.value)} placeholder="اسم الصنف بالعربي" />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>الاسم بالإنجليزي</Label>
            <Input value={nameEn} onChange={(e) => setNameEn(e.target.value)} placeholder="Item name in English" dir="ltr" />
          </div>
          <div className="space-y-2">
            <Label>الحد الأدنى للمخزون</Label>
            <Input type="number" min="0" step="0.001" value={minStock} onChange={(e) => setMinStock(e.target.value)} dir="ltr" />
          </div>
          <div className="space-y-2">
            <Label>الحد الأقصى للمخزون</Label>
            <Input type="number" min="0" step="0.001" value={maxStock} onChange={(e) => setMaxStock(e.target.value)} dir="ltr" placeholder="اختياري" />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>الوصف</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="وصف اختياري للصنف" />
          </div>
        </CardContent>
      </Card>

      {mode === "create" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>الباركودات</span>
              <Button variant="outline" size="sm" onClick={addBarcode} type="button">
                <Plus className="size-4" /> إضافة باركود
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {barcodes.map((barcode, i) => (
              <div key={i} className="flex gap-2">
                <Input value={barcode} onChange={(e) => setBarcode(i, e.target.value)} placeholder="أدخل الباركود" dir="ltr" className="font-mono" />
                {barcodes.length > 1 && (
                  <Button variant="ghost" size="icon" onClick={() => removeBarcode(i)} type="button">
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Button onClick={submit} disabled={pending} size="lg">
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
        {mode === "edit" ? "حفظ التعديلات" : "إنشاء الصنف"}
      </Button>
    </div>
  );
}
