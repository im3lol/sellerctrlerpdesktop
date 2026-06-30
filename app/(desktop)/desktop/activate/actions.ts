"use server";

import { redirect } from "next/navigation";
import {
  validateOfflineCode,
  validateOnline,
  saveOnlineActivation,
  saveOfflineActivation,
} from "@/lib/desktop/activation";
import { isDesktopMode } from "@/lib/desktop/runtime";
import { ALL_MODULES } from "@/lib/erp/module-list";

export type ActivateState = { error?: string; success?: boolean; tenantName?: string };

export async function activateAction(_prev: ActivateState, formData: FormData): Promise<ActivateState> {
  if (!isDesktopMode()) return { error: "غير متاح خارج وضع Desktop" };

  const mode = String(formData.get("mode") ?? "online");

  if (mode === "online") {
    const serverUrl = String(formData.get("serverUrl") ?? "").trim();
    const token = String(formData.get("token") ?? "").trim();
    if (!serverUrl) return { error: "الرجاء إدخال رابط SellerCtrl" };
    if (!token) return { error: "الرجاء إدخال رمز الترخيص" };

    const result = await validateOnline(serverUrl, token);
    if (!result.ok) {
      const MSG: Record<string, string> = {
        invalid_token: "رمز الترخيص غير صحيح — تحقّق من الرمز مع فريق SellerCtrl",
        revoked: "رمز الترخيص محظور — يرجى التواصل مع فريق SellerCtrl",
        expired: "انتهت صلاحية الرخصة — يرجى تجديد اشتراكك",
        network_error: `تعذّر الوصول إلى الخادم. تحقّق من رابط SellerCtrl والاتصال بالإنترنت.`,
      };
      return { error: MSG[result.error] ?? result.error };
    }

    await saveOnlineActivation(serverUrl, token, result.modules, result.expiresAt);
    redirect("/desktop/setup");
  }

  if (mode === "offline") {
    const code = String(formData.get("offlineCode") ?? "").trim();
    if (!code) return { error: "الرجاء إدخال كود التفعيل" };
    if (!validateOfflineCode(code)) {
      return { error: "كود التفعيل غير صحيح — تحقّق من الكود الذي أرسله لك فريق SellerCtrl" };
    }
    await saveOfflineActivation([...ALL_MODULES]);
    redirect("/desktop/setup");
  }

  return { error: "طريقة تفعيل غير معروفة" };
}
