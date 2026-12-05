import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { all } from "@/lib/db";
import { ops } from "@/lib/ops";
import { getBlokList } from "@/lib/data";
import { AKTIF, listTugas } from "@/lib/tugas";
import { deadlineFor, type Akses } from "@/lib/rules";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type BlokRow = {
  block_id: number;
  kab_id: string;
  kab: string | null;
  kelas: string;
  repeated_ha: number;
  last_year: number;
  full_obs_years: number;
  status: string;
};
type TugasRow = { block_id: number; status: string; pemilik: string | null; tenggat: string; created_at: string; is_demo: number };
type KonteksRow = { block_id: number; kawasan: string; pemangku: string; vegetasi: string; cek_ulang: string | null };
type KunjAkhir = { block_id: number; tanggal: string; muka_air_cm: number | null; kondisi_tabat: string | null };

const HEADER = [
  "id_blok",
  "kabupaten",
  "kelas",
  "luas_berulang_ha",
  "tahun_jejak_terakhir",
  "obs_lengkap_thn",
  "status_hidrologis",
  "tmat_terakhir_cm",
  "kondisi_tabat_terkini",
  "kawasan",
  "pemangku_kewenangan",
  "status_tugas",
  "pemilik_tugas",
  "tenggat_aman",
  "jadwal_cek_ulang",
  "bujur",
  "lintang",
  "data_lapangan_demo",
];

const sel = (v: unknown): string => {
  if (v === null || v === undefined) return "";
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const koor = (n: number | null | undefined) => (typeof n === "number" && Number.isFinite(n) ? n.toFixed(5) : "");

export async function GET(req: NextRequest) {
  const r = await requireRole(["koordinator", "kampus"]);
  if ("error" in r) return r.error;

  // ?kab= menerima kab_id (seperti filter beranda); nilai tak dikenal diabaikan agar tidak menghasilkan CSV kosong diam-diam.
  const kabParam = req.nextUrl.searchParams.get("kab");
  const kabRow = kabParam ? all<{ kab_id: string; nama: string }>("select kab_id, nama from kabupaten where kab_id = ?", kabParam)[0] : undefined;
  const kabFilter = kabRow?.kab_id;
  const blok = [
    ...getBlokList({ kelas: "P1", kab: kabFilter, limit: 2000 }),
    ...getBlokList({ kelas: "P2", kab: kabFilter, limit: 2000 }),
  ] as unknown as BlokRow[];

  const koordinat = new Map(
    all<{ block_id: number; lon: number | null; lat: number | null }>("select block_id, lon, lat from blocks where kelas in ('P1','P2')").map((k) => [
      Number(k.block_id),
      k,
    ]),
  );
  const akses = new Map(all<{ block_id: number; akses: Akses }>("select block_id, akses from seed_akses").map((a) => [Number(a.block_id), a.akses]));
  const konteks = new Map(
    all<KonteksRow>("select block_id, kawasan, pemangku, vegetasi, cek_ulang from seed_konteks_blok").map((kx) => [Number(kx.block_id), kx]),
  );

  const o = ops();
  const kunjRows = o
    .prepare("SELECT block_id, tanggal, muka_air_cm, kondisi_tabat FROM kunjungan ORDER BY tanggal DESC, created_at DESC, kunjungan_id DESC")
    .all() as KunjAkhir[];
  const kunjMap = new Map<number, KunjAkhir>();
  for (const kr of kunjRows) {
    if (!kunjMap.has(kr.block_id)) kunjMap.set(kr.block_id, kr);
  }

  const tugasAktif = new Map<number, TugasRow>();
  for (const t of listTugas() as unknown as TugasRow[]) {
    if (!(AKTIF as readonly string[]).includes(t.status) && t.status !== "terbukti") continue;
    const key = Number(t.block_id);
    const cur = tugasAktif.get(key);
    if (!cur || String(t.created_at) > String(cur.created_at)) tugasAktif.set(key, t);
  }

  const baris = blok.map((b) => {
    const id = Number(b.block_id);
    const t = tugasAktif.get(id);
    const k = koordinat.get(id);
    const a = akses.get(id);
    const kx = konteks.get(id);
    const kj = kunjMap.get(id);
    const tenggat = t?.tenggat ?? (a ? deadlineFor(a) : "");
    const demo = (t && Number(t.is_demo) === 1) || (!t && a) ? 1 : 0;
    return [
      id,
      b.kab ?? "",
      b.kelas,
      Number(b.repeated_ha ?? 0).toFixed(1),
      b.last_year || "",
      Number(b.full_obs_years ?? 0).toFixed(1),
      b.status,
      kj?.muka_air_cm ?? "",
      kj?.kondisi_tabat ?? "",
      kx?.kawasan ?? "",
      kx?.pemangku ?? "",
      t?.status ?? "",
      t?.pemilik ?? "",
      tenggat,
      kx?.cek_ulang ?? "",
      koor(k?.lon),
      koor(k?.lat),
      demo,
    ];
  });

  const body = "\uFEFF" + [HEADER, ...baris].map((row) => row.map(sel).join(",")).join("\r\n") + "\r\n";
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="tabat-prioritas-2027${kabRow ? `-${kabRow.nama.replace(/[^\w-]+/g, "_")}` : ""}.csv"`,
    },
  });
}
