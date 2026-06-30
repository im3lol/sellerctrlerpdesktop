"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { createDesktopWarehouseAction } from "@/app/(desktop)/desktop/actions/erp-documents";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function DesktopWarehouseForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [code, setCode] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [location, setLocation] = useState("");

  const submit = () => {
    if (!code.trim()) return toast.error("أدخل كود المستودع");
    if (!nameAr.trim()) return toast.error("أدخل اسم المستودع");
    startTransition(async () => {
      const result = await createDesktopWarehouseAction({ code: code.trim(), nameAr: nameAr.trim(), location: location.trim() });
      if (result.ok) {
        toast.success("تم إنشاء المستودع");
        router.push("/desktop/erp/inventory/warehouses");
        router.refresh();
      } else {
        toast.error(result.error ?? "تعذر إنشاء المستودع");
      }
    });
  };

  return (
    <Card>
      <CardHeader><CardTitle>إضافة مستودع جديد</CardTitle></CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-[160px_1fr_1fr_auto]">
        <div className="space-y-2">
          <Label>الكود *</Label>
          <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="مثال: WH01" />
        </div>
        <div className="space-y-2">
          <Label>الاسم *</Label>
          <Input value={nameAr} onChange={(e) => setNameAr(e.target.value)} placeholder="اسم المستودع" />
        </div>
        <div className="space-y-2">
          <Label>الموقع</Label>
          <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="العنوان / الموقع" />
        </div>
        <div className="flex items-end">
          <Button onClick={submit} disabled={pending} className="w-full">
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            إضافة
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
