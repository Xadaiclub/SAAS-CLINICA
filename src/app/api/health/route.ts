import { db } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.execute(sql`select 1`);
    return Response.json({ ok: true });
  } catch (erro) {
    // O erro real precisa aparecer na observability do Workers — o cold
    // connect do edge já hangou 500s (ver ledger 2026-12-15).
    console.error("[health] banco indisponível:", erro);
    return Response.json({ ok: false }, { status: 500 });
  }
}
