"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { activateAction, type ActivateState } from "./actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" disabled={pending}>
      {pending ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
      تفعيل النظام
    </Button>
  );
}

export function ActivateForm() {
  const [state, action] = useActionState<ActivateState, FormData>(activateAction, {});
  return (
    <form action={action} className="space-y-5">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-bold">كود التفعيل</h1>
        <p className="text-sm text-muted-foreground">
          النظام يعمل دون إنترنت — أدخل الكود الذي أرسله لك فريق SellerCtrl.
        </p>
      </div>

      {state.error && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      {state.success && (
        <Alert className="border-green-200 bg-green-50 text-green-800">
          <CheckCircle2 className="size-4 text-green-600" />
          <AlertDescription>تم التفعيل بنجاح. جاري الانتقال…</AlertDescription>
        </Alert>
      )}

      <div className="space-y-2">
        <Label htmlFor="code">كود التفعيل</Label>
        <Input
          id="code"
          name="code"
          dir="ltr"
          required
          autoFocus
          placeholder="XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX"
          className="font-mono tracking-widest text-center uppercase"
          maxLength={39}
        />
        <p className="text-xs text-muted-foreground">
          الكود مؤلّف من 32 حرفًا (4 مجموعات مفصولة بشرطة).
        </p>
      </div>

      <SubmitButton />
    </form>
  );
}
