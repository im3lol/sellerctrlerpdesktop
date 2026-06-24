"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { createDesktopAccountAction } from "@/app/(desktop)/desktop/actions/erp-documents";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const selectClass = "h-10 w-full rounded-xl border border-input bg-background px-3 text-sm shadow-sm";

export function DesktopAccountForm() {
  const [pending, startTransition] = useTransition();
  const [code, setCode] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [type, setType] = useState<"ASSET" | "LIABILITY" | "EQUITY" | "REVENUE" | "EXPENSE">("ASSET");

  const submit = () => {
    if (!code.trim()) return toast.error("أدخل كود الحساب");
    if (!nameAr.trim()) return toast.error("أدخل اسم الحساب");
    startTransition(async () => {
      const result = await createDesktopAccountAction({ code, nameAr, type });
      if (result.ok) {
        toast.success("تم إنشاء الحساب");
        setCode("");
        setNameAr("");
        setType("ASSET");
      } else {
        toast.error(result.error ?? "تعذر إنشاء الحساب");
      }
    });
  };

  return (
    <Card>
      <CardHeader><CardTitle>إضافة حساب جديد</CardTitle></CardHeader>
      <CardContent className="grid gap-4 lg:grid-cols-[160px_1fr_220px_auto]">
        <div className="space-y-2">
          <Label>الكود</Label>
          <Input value={code} onChange={(event) => setCode(event.target.value)} placeholder="مثال 1010" />
        </div>
        <div className="space-y-2">
          <Label>اسم الحساب</Label>
          <Input value={nameAr} onChange={(event) => setNameAr(event.target.value)} placeholder="مثال: خزينة الفرع الرئيسي" />
        </div>
        <div className="space-y-2">
          <Label>النوع</Label>
          <select className={selectClass} value={type} onChange={(event) => setType(event.target.value as typeof type)}>
            <option value="ASSET">أصل</option>
            <option value="LIABILITY">التزام</option>
            <option value="EQUITY">حقوق ملكية</option>
            <option value="REVENUE">إيراد</option>
            <option value="EXPENSE">مصروف</option>
          </select>
        </div>
        <div className="flex items-end">
          <Button onClick={submit} disabled={pending} className="w-full">
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
            إضافة
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
