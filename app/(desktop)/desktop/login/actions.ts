"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth";

export type DesktopLoginState = { error?: string };

export async function desktopLoginAction(
  _previous: DesktopLoginState,
  formData: FormData,
): Promise<DesktopLoginState> {
  try {
    await signIn("credentials", {
      email: formData.get("identifier"),
      password: formData.get("password"),
      redirectTo: "/desktop",
    });
  } catch (error) {
    if (error instanceof AuthError) return { error: "اسم المستخدم أو كلمة المرور غير صحيحة" };
    throw error;
  }
  return {};
}
