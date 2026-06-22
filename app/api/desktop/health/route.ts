import { NextResponse } from "next/server";
import { desktopMeta } from "@/db/desktop-schema";
import { getDesktopDrizzle } from "@/lib/desktop/db";
import { isDesktopMode } from "@/lib/desktop/runtime";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDesktopMode()) return new NextResponse(null, { status: 404 });
  const rows = await getDesktopDrizzle().db.select().from(desktopMeta);
  return NextResponse.json({
    ok: true,
    runtime: "desktop",
    schema: Object.fromEntries(rows.map((row) => [row.key, row.value])),
  });
}
