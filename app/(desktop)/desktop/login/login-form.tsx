"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, Loader2, LogIn } from "lucide-react";
import { desktopLoginAction, type DesktopLoginState } from "./actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" disabled={pending}>
      {pending ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />}
      تسجيل الدخول
    </Button>
  );
}
export function DesktopLoginForm({ setupComplete }: { setupComplete: boolean }) {
  const [state, action] = useActionState<DesktopLoginState, FormData>(desktopLoginAction, {});
  return (
    <form action={action} className="space-y-5">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-bold">دخول SellerCtrl Desktop</h1>
        <p className="text-sm text-muted-foreground">استخدم حساب المدير المحلي للوصول إلى شركتك.</p>
      </div>
      {setupComplete && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-center text-sm font-medium text-green-700">
          تم إنشاء الشركة والحساب المحلي بنجاح.
        </div>
      )}
      {state.error && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <div className="space-y-2">
        <Label htmlFor="identifier">البريد الإلكتروني أو اسم المستخدم</Label>
        <Input id="identifier" name="identifier" dir="ltr" required autoFocus autoComplete="username" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">كلمة المرور</Label>
        <Input id="password" name="password" type="password" dir="ltr" required autoComplete="current-password" />
      </div>
      <SubmitButton />
      <p className="text-center text-xs text-muted-foreground">المصادقة تتم داخل قاعدة البيانات المحلية.</p>
    </form>
  );
}
