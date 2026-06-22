"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, Database, Loader2 } from "lucide-react";
import { initializeDesktopAction, type DesktopSetupState } from "./actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" disabled={pending}>
      {pending ? <Loader2 className="size-4 animate-spin" /> : <Database className="size-4" />}
      إنشاء قاعدة الشركة المحلية
    </Button>
  );
}
export function DesktopSetupForm() {
  const [state, action] = useActionState<DesktopSetupState, FormData>(initializeDesktopAction, {});
  return (
    <form action={action} className="space-y-5">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-bold">إعداد SellerCtrl Desktop</h1>
        <p className="text-sm text-muted-foreground">أنشئ أول شركة وحساب مدير. البيانات تحفظ على هذا الجهاز فقط.</p>
      </div>

      {state.error && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-2">
        <Label htmlFor="companyName">اسم الشركة</Label>
        <Input id="companyName" name="companyName" required autoFocus />
      </div>
      <div className="space-y-2">
        <Label htmlFor="adminName">اسم مدير النظام</Label>
        <Input id="adminName" name="adminName" required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="username">اسم المستخدم</Label>
          <Input id="username" name="username" dir="ltr" required autoComplete="username" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">البريد الإلكتروني</Label>
          <Input id="email" name="email" type="email" dir="ltr" required autoComplete="email" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="password">كلمة المرور</Label>
          <Input id="password" name="password" type="password" dir="ltr" minLength={8} required autoComplete="new-password" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="passwordConfirm">تأكيد كلمة المرور</Label>
          <Input id="passwordConfirm" name="passwordConfirm" type="password" dir="ltr" minLength={8} required autoComplete="new-password" />
        </div>
      </div>
      <SubmitButton />
      <p className="text-center text-xs text-muted-foreground">لا يتم إرسال البيانات إلى أي خادم خارجي.</p>
    </form>
  );
}
