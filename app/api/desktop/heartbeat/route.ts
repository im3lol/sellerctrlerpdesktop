import { heartbeat } from "@/lib/desktop/activation";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    await heartbeat();
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false });
  }
}
