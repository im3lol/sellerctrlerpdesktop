"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { createDesktopPartnerAction, updateDesktopPartnerAction } from "@/app/(desktop)/desktop/actions/erp-documents";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const selectClass = "h-10 w-full rounded-xl border border-input bg-background px-3 text-sm shadow-sm";

type PartnerType = "SUPPLIER" | "CUSTOMER";

type Props = {
  mode: "create" | "edit";
  partnerType: PartnerType;
  initial?: {
    id: string;
    code: string;
    nameAr: string;
    nameEn?: string | null;
    phone?: string | null;
    email?: string | null;
    taxNumber?: string | null;
  };
};

export function DesktopPartnerForm({ mode, partnerType, initial }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [code, setCode] = useState(initial?.code ?? "");
  const [nameAr, setNameAr] = useState(initial?.nameAr ?? "");
  const [nameEn, setNameEn] = useState(initial?.nameEn ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [taxNumber, setTaxNumber] = useState(initial?.taxNumber ?? "");

  const typeLabel = partnerType === "SUPPLIER" ? "مورد" : "عميل";
  const backHref = partnerType === "SUPPLIER" ? "/desktop/erp/purchases" : "/desktop/erp/sales";

  const submit = () => {
    if (!code.trim()) return toast.error("أدخل كود الجهة");
    if (!nameAr.trim()) return toast.error("أدخل اسم الجهة بالعربي");
    startTransition(async () => {
      const data = { code: code.trim(), nameAr: nameAr.trim(), nameEn: nameEn.trim(), phone: phone.trim(), email: email.trim(), taxNumber: taxNumber.trim(), type: partnerType };
      const result = mode === "edit" && initial
        ? await updateDesktopPartnerAction({ ...data, id: initial.id })
        : await createDesktopPartnerAction(data);
      if (result.ok) {
        toast.success(mode === "edit" ? `تم تعديل ${typeLabel}` : `تم إنشاء ${typeLabel}`);
        router.push(backHref);
        router.refresh();
      } else {
        toast.error(result.error ?? "تعذر الحفظ");
      }
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{mode === "edit" ? `تعديل ${typeLabel}` : `إضافة ${typeLabel} جديد`}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>الكود *</Label>
          <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="مثال: S001" disabled={mode === "edit"} />
        </div>
        <div className="space-y-2">
          <Label>النوع</Label>
          <select className={selectClass} value={partnerType} disabled>
            <option value="SUPPLIER">مورد</option>
            <option value="CUSTOMER">عميل</option>
          </select>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label>الاسم بالعربي *</Label>
          <Input value={nameAr} onChange={(e) => setNameAr(e.target.value)} placeholder="الاسم الكامل بالعربي" />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label>الاسم بالإنجليزي</Label>
          <Input value={nameEn} onChange={(e) => setNameEn(e.target.value)} placeholder="Full name in English" dir="ltr" />
        </div>
        <div className="space-y-2">
          <Label>الهاتف</Label>
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="05xxxxxxxx" dir="ltr" />
        </div>
        <div className="space-y-2">
          <Label>البريد الإلكتروني</Label>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="example@domain.com" dir="ltr" />
        </div>
        <div className="space-y-2">
          <Label>الرقم الضريبي</Label>
          <Input value={taxNumber} onChange={(e) => setTaxNumber(e.target.value)} placeholder="رقم تسجيل ضريبة القيمة المضافة" dir="ltr" />
        </div>
        <div className="flex items-end">
          <Button onClick={submit} disabled={pending} className="w-full">
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            حفظ
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
