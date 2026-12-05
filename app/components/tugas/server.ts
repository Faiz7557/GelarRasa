import "server-only";
import { all, one } from "@/lib/db";
import { ops } from "@/lib/ops";
import { daysBetween, deadlineFor, type Akses } from "@/lib/rules";
import { listTugas } from "@/lib/tugas";
import type { Bukti, TugasKartu } from "./types";

/** Semua tugas + penanda 'minggu ini' + tenggat bawaan dari akses blok. */
export function bangunKartu(asOf: string): TugasKartu[] {
  const konteksMap = new Map(
    all<{ block_id: number; kawasan: string; pemangku: string }>("select block_id, kawasan, pemangku from seed_konteks_blok").map((k) => [k.block_id, k]),
  );
  return (listTugas() as unknown as TugasKartu[]).map((r) => {
    const sisa = daysBetween(asOf, r.tenggat);
    const aktif = r.status !== "terbukti" && r.status !== "ditolak";
    const a = one<{ akses: Akses }>("select akses from seed_akses where block_id = ?", r.block_id)?.akses ?? null;
    const kx = konteksMap.get(r.block_id);
    return {
      ...r,
      mingguIni: aktif && !r.terlambat && sisa >= 0 && sisa <= 7,
      tenggatBawaan: deadlineFor(a),
      kawasan: kx?.kawasan ?? null,
      pemangku: kx?.pemangku ?? null,
    };
  });
}

/** Kunjungan berfoto terakhir (+ kunjungan awal pembanding bila ada >1 foto) per blok. */
export function buktiPerBlok(blockIds: number[]): Record<number, Bukti> {
  const out: Record<number, Bukti> = {};
  const q = ops().prepare(
    "SELECT foto, tanggal, muka_air_cm, kondisi_tabat, jenis FROM kunjungan WHERE block_id = ? AND foto IS NOT NULL AND foto <> '' ORDER BY tanggal DESC, created_at DESC, kunjungan_id DESC LIMIT 5",
  );
  for (const id of new Set(blockIds)) {
    const rows = q.all(id) as Bukti[];
    if (rows.length > 0) {
      const akhir = rows[0];
      const awal = rows.length > 1 ? rows[rows.length - 1] : null;
      out[id] = { ...akhir, sebelum: awal && awal.tanggal !== akhir.tanggal ? awal : null };
    }
  }
  return out;
}
