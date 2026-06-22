"use server";

import { signOut } from "@/auth";

export async function desktopSignOutAction() {
  await signOut({ redirectTo: "/desktop/login" });
}
