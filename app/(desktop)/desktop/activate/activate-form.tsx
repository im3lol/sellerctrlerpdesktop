"use client";

import { useState } from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Globe, KeyRound, Loader2, WifiOff } from "lucide-react";
import { activateAction, type ActivateState } from "./actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Mode = "online" | "offline";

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
  const [mode, setMode] = useState<Mode>("online");
  const [state, action] = useActionState<ActivateState, FormData>(activateAction, {});

  return (
    <form action={action} className="space-y-5">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-bold">تفعيل النظام</h1>
        <p className="text-sm text-muted-foreground">
          ربط التطبيق بحسابك على SellerCtrl يتيح التحكم في الموديولز النشطة تلقائيًا.
        </p>
      </div>

      {/* Mode toggle */}
      <div className="grid grid-cols-2 rounded-xl border p-1 gap-1">
        <button
          type="button"
          onClick={() => setMode("online")}
          className={cn(
            "flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors",
            mode === "online" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Globe className="size-4" />
          ربط بالويب
        </button>
        <button
          type="button"
          onClick={() => setMode("offline")}
          className={cn(
            "flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors",
            mode === "offline" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          <WifiOff className="size-4" />
          بلا إنترنت
        </button>
      </div>

      <input type="hidden" name="mode" value={mode} />

      {state.error && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      {state.success && (
        <Alert className="border-green-200 bg-green-50 text-green-800">
          <CheckCircle2 className="size-4 text-green-600" />
          <AlertDescription>
            {state.tenantName ? `تم التفعيل لـ "${state.tenantName}". جاري الانتقال…` : "تم التفعيل. جاري الانتقال…"}
          </AlertDescription>
        </Alert>
      )}

      {mode === "online" ? (
        <>
          <div className="space-y-2">
            <Label htmlFor="serverUrl">رابط SellerCtrl الخاص بك</Label>
            <Input
              id="serverUrl"
              name="serverUrl"
              dir="ltr"
              required={mode === "online"}
              placeholder="https://mycompany.sellerctrl.com"
              className="font-mono text-sm"
              type="url"
            />
            <p className="text-xs text-muted-foreground">الرابط الكامل لنسخة SellerCtrl السحابية.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="token">رمز الترخيص</Label>
            <Input
              id="token"
              name="token"
              dir="ltr"
              required={mode === "online"}
              placeholder="XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX"
              className="font-mono tracking-widest text-center uppercase"
              maxLength={39}
            />
            <p className="text-xs text-muted-foreground">
              رمز مُوَلَّد من لوحة إدارة SellerCtrl ← أكواد Desktop.
            </p>
          </div>
        </>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="offlineCode">كود التفعيل بلا إنترنت</Label>
          <Input
            id="offlineCode"
            name="offlineCode"
            dir="ltr"
            required={mode === "offline"}
            placeholder="XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX"
            className="font-mono tracking-widest text-center uppercase"
            maxLength={39}
          />
          <p className="text-xs text-muted-foreground">كود ثابت يُفعّل النظام بجميع الموديولز بدون اتصال.</p>
        </div>
      )}

      <SubmitButton />
    </form>
  );
}
