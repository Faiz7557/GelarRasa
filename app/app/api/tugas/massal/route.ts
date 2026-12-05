import { NextRequest, NextResponse } from "next/server";
import { fail, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { ops } from "@/lib/ops";
import { PEOPLE, isPersonaId } from "@/lib/people";
import { catat, isIsoDate } from "@/lib/tugas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const r = await requireRole(["koordinator"]);
  if ("error" in r) return r.error;

  let b: Record<string, unknown>;
  try {
    b = await req.json();
    if (typeof b !== "object" || b === null || Array.isArray(b)) throw new Error();
  } catch {
    return fail("Isi permintaan bukan JSON yang valid.");
  }

  if (!Array.isArray(b.tugas_ids) || b.tugas_ids.length < 1 || b.tugas_ids.length > 100) {
    return fail("tugas_ids harus berisi 1 sampai 100 tugas.");
  }
  if (!b.tugas_ids.every((x) => typeof x === "string" && /^T-\d{6}$/.test(x))) {
    return fail("Format tugas_id tidak valid.");
  }
  const pemilik = b.pemilik;
  if (!isPersonaId(pemilik)) return fail("Pemilik tugas tidak dikenal.");
  const tenggatManual = b.tenggat === undefined || b.tenggat === null || b.tenggat === "" ? null : b.tenggat;
  if (tenggatManual !== null && !isIsoDate(tenggatManual)) {
    return fail("Format tenggat harus YYYY-MM-DD.");
  }

  const h = ops();
  const ids = [...new Set(b.tugas_ids as string[])];
  const now = new Date().toISOString();
  let disetujui = 0;

  h.transaction(() => {
    const qGet = h.prepare("SELECT tugas_id, block_id, status, tenggat FROM tugas WHERE tugas_id = ?");
    const qUpd = h.prepare("UPDATE tugas SET status = 'disetujui', pemilik = ?, tenggat = ?, updated_at = ? WHERE tugas_id = ?");
    for (const id of ids) {
      const cur = qGet.get(id) as { tugas_id: string; block_id: number; status: string; tenggat: string } | undefined;
      if (!cur || cur.status !== "usulan") continue;
      qUpd.run(pemilik, (tenggatManual as string | null) ?? cur.tenggat, now, id);
      disetujui++;
    }
    if (disetujui > 0) {
      catat(r.persona.id, "setujui", ids[0], `Menyetujui massal ${disetujui} usulan tugas kepada ${PEOPLE[pemilik].nama}`);
    }
  })();

  if (disetujui === 0) return NextResponse.json({ data: { disetujui: 0 } }, { status: 200 });
  return ok({ disetujui, pemilik });
}
