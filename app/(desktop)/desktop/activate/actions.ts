"use server";

import { redirect } from "next/navigation";
import { validateActivationCode, saveActivationCode } from "@/lib/desktop/activation";
import { isDesktopMode } from "@/lib/desktop/runtime";

export type ActivateState = { error?: string; success?: boolean };

export async function activateAction(_prev: ActivateState, formData: FormData): Promise<ActivateState> {
  if (!isDesktopMode()) return { error: "غير متاح خارج وضع Desktop" };

  const code = String(formData.get("code") ?? "").trim();
  if (!code) return { error: "الرجاء إدخال كود التفعيل" };

  if (!validateActivationCode(code)) {
    return { error: "كود التفعيل غير صحيح — تحقّق من الكود الذي أرسله لك فريق SellerCtrl" };
  }

  await saveActivationCode(code);
  redirect("/desktop/setup");
}
