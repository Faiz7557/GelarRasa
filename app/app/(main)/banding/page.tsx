import Link from "next/link";
import { Card, CardTitle } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import { LABEL_KAWASAN, LABEL_KELAS, LABEL_VEGETASI, type Kawasan, type Kelas, type Vegetasi } from "@/lib/copy";
import { all } from "@/lib/db";
import { getBlok, getRingkasan } from "@/lib/data";
import { fmtHa, fmtNum, fmtPct, fmtTanggal } from "@/lib/format";
import { AMBANG_AIR_CM } from "@/lib/rules";

export const dynamic = "force-dynamic";

// Pasangan bawaan dipilih agar kontras strateginya langsung terlihat: sama-sama Pulang Pisau, beda tipe.
const BLOK_A = 50980; // Tipe 3 · kantong berulang (P1)
const BLOK_B = 49985; // Tipe 2 · jejak di luar tahun kering (CEK)
const KAB_A = "Pulang Pisau";
const KAB_B = "Sukamara";

const LABEL_TIPE: Record<number, string> = {
  0: "Tanpa jejak",
  1: "Tipe 1 · jejak sekali di tahun kering",
  2: "Tipe 2 · jejak di luar tahun kering ekstrem",
  3: "Tipe 3 · kantong berulang",
};
const STRATEGI_TIPE: Record<number, string> = {
  0: "Tidak perlu tindakan khusus; tetap dalam pemantauan rutin.",
  1: "Pantau saat kemarau ekstrem; siagakan patroli bila El Niño/IOD+ diumumkan.",
  2: "Cek pemicu non-iklim (pembukaan lahan, akses jalan/kanal baru) sebelum menyekat.",
  3: `Sekat kanal & basahi gambut; jaga TMAT ≤ ${AMBANG_AIR_CM} cm sebelum 1 Agustus.`,
};

type Baris = { label: string; a: React.ReactNode; b: React.ReactNode; kunciA: string; kunciB: string };
const baris = (label: string, a: string | number, b: string | number, tampilA?: React.ReactNode, tampilB?: React.ReactNode): Baris => ({
  label,
  a: tampilA ?? a,
  b: tampilB ?? b,
  kunciA: String(a),
  kunciB: String(b),
});

function Tabel({ judulA, judulB, rows }: { judulA: React.ReactNode; judulB: React.ReactNode; rows: Baris[] }) {
  return (
    <Card padded={false} className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-left text-[14px]">
        <thead>
          <tr className="border-b border-line bg-panel-2">
            <th className="w-[28%] p-3 text-[12px] font-medium text-ink-3">Aspek</th>
            <th className="p-3 font-display text-[16px] font-semibold text-ink">{judulA}</th>
            <th className="p-3 font-display text-[16px] font-semibold text-ink">{judulB}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const beda = r.kunciA !== r.kunciB;
            return (
              <tr key={r.label} className={cn("border-b border-line last:border-0", beda && "bg-sorot/15")}>
                <th scope="row" className="p-3 align-top text-[13px] font-medium text-ink-2">
                  {r.label}
                  {beda && <span className="ml-1.5 text-[11px] font-semibold text-aksen">· beda</span>}
                </th>
                <td className="p-3 align-top text-ink">{r.a}</td>
                <td className="p-3 align-top text-ink">{r.b}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}

const idBlok = (s: string | undefined, d: number) => (s && /^\d{1,9}$/.test(s) ? Number(s) : d);

function BandingBlok({ a, b }: { a: number; b: number }) {
  const da = getBlok(a);
  const db = getBlok(b);
  if (!da || !db) {
    return <p className="rounded-card border border-line bg-panel p-4 text-ink-2">Blok #{!da ? a : b} tidak ditemukan. Periksa nomor blok.</p>;
  }
  const v = (d: NonNullable<ReturnType<typeof getBlok>>) => {
    const k = d.block as Record<string, number | string>;
    const n = (key: string) => Number(k[key] ?? 0);
    const tipe = n("tipe");
    const tahun = d.years.filter((y) => y.pos_cells > 0).map((y) => y.tahun);
    const muka = d.kunjungan[0]?.muka_air_cm;
    const rusak = d.tabat.filter((t) => ["rembes", "rusak", "jebol"].includes(t.kondisi_terkini)).length;
    return {
      kab: (d.kab as { nama?: string } | null)?.nama ?? "-",
      kelas: LABEL_KELAS[k.kelas as Kelas] ?? String(k.kelas),
      tipe,
      tahun: `${tahun.length}/10 tahun`,
      tahunList: tahun.join(", ") || "-",
      berulang: fmtPct(n("repeated_pct")),
      luas: fmtHa(n("repeated_ha"), 1),
      elnino: fmtPct(n("elnino_pct")),
      terakhir: n("last_year") ? String(n("last_year")) : "-",
      obs: `${fmtNum(n("full_obs_years"), 1)} dari 10 tahun`,
      kawasan: d.konteks ? (LABEL_KAWASAN[d.konteks.kawasan as Kawasan] ?? d.konteks.kawasan) : "-",
      pemangku: d.konteks?.pemangku ?? "-",
      vegetasi: d.konteks ? (LABEL_VEGETASI[d.konteks.vegetasi as Vegetasi] ?? d.konteks.vegetasi) : "-",
      akses: d.akses ?? "-",
      tabat: d.tabat.length ? `${d.tabat.length} sekat · ${rusak} perlu perbaikan` : "Belum ada sekat",
      air: muka == null ? "Belum diukur" : `${muka} cm (${muka <= AMBANG_AIR_CM ? "aman" : "kering"})`,
      tenggat: fmtTanggal(d.tenggat),
      tindakan: d.jawaban.tindakan,
    };
  };
  const A = v(da);
  const B = v(db);
  const judul = (id: number) => (
    <Link href={`/blok/${id}`} className="underline decoration-line-2 underline-offset-4 hover:decoration-ink">
      Blok #{id}
    </Link>
  );
  const rows: Baris[] = [
    baris("Kabupaten", A.kab, B.kab),
    baris("Kelas prioritas", A.kelas, B.kelas),
    baris("Pola jejak", A.tipe, B.tipe, LABEL_TIPE[A.tipe] ?? A.tipe, LABEL_TIPE[B.tipe] ?? B.tipe),
    baris("Tahun berjejak", A.tahunList, B.tahunList, `${A.tahun} (${A.tahunList})`, `${B.tahun} (${B.tahunList})`),
    baris("Sel berulang", A.berulang, B.berulang),
    baris("Luas berulang", A.luas, B.luas),
    baris("Jejak di tahun kering ekstrem", A.elnino, B.elnino),
    baris("Jejak terakhir", A.terakhir, B.terakhir),
    baris("Kelengkapan pengamatan", A.obs, B.obs),
    baris("Kawasan (DEMO)", A.kawasan, B.kawasan),
    baris("Pemangku kewenangan (DEMO)", A.pemangku, B.pemangku),
    baris("Tutupan (DEMO)", A.vegetasi, B.vegetasi),
    baris("Akses (DEMO)", A.akses, B.akses),
    baris("Sekat kanal (DEMO)", A.tabat, B.tabat),
    baris("Muka air terakhir (DEMO)", A.air, B.air),
    baris("Tenggat aman", A.tenggat, B.tenggat),
    baris("Strategi intervensi", A.tipe, B.tipe, <strong>{STRATEGI_TIPE[A.tipe]}</strong>, <strong>{STRATEGI_TIPE[B.tipe]}</strong>),
    baris("Langkah berikutnya", A.tindakan, B.tindakan),
  ];
  return <Tabel judulA={judul(a)} judulB={judul(b)} rows={rows} />;
}

type KabOpsi = { kab_id: string; nama: string };
type KabAgg = { n: number; p1: number; p2: number; cek: number; pantau: number; ha: number; obs: number; hotspot: number };

function BandingKab({ a, b }: { a: KabOpsi; b: KabOpsi }) {
  const siap = new Map(getRingkasan().per_kabupaten.map((k) => [k.kab_id, k]));
  const v = (k: KabOpsi) => {
    const g = all<KabAgg>(
      `select sum(kelas != 'LAIN') n,
              sum(kelas='P1') p1, sum(kelas='P2') p2, sum(kelas='CEK') cek, sum(kelas='PANTAU') pantau,
              coalesce(sum(case when kelas in ('P1','P2') then repeated_ha end), 0) ha,
              coalesce(avg(case when kelas != 'LAIN' then full_obs_years end), 0) obs,
              sum(hotspot) hotspot
       from blocks where kab_id = ?`,
      k.kab_id,
    )[0];
    const s = siap.get(k.kab_id);
    const t = getRingkasan({ kab: k.kab_id }).tugas;
    // Blok Dipantau (Tipe 1) hanya butuh pemantauan, jadi tidak ikut menentukan strategi utama.
    const kantong = g.p1 + g.p2;
    const sekat = `sekat & basahi ${kantong} blok kantong berulang (${fmtHa(g.ha)})`;
    const cek = `cek pemicu non-iklim di ${g.cek} blok`;
    const strategi = `${kantong >= g.cek ? `Utamakan ${sekat}, lalu ${cek}` : `Utamakan ${cek}, lalu ${sekat}`}; pantau ${g.pantau} blok lainnya.`;
    return {
      g,
      siap: s ? `${s.siap}/${s.wajib} blok P1 (${fmtPct(s.pct)})` : "Tidak ada blok P1",
      tugas: `${t.terlambat} terlambat · ${t.minggu_ini} minggu ini · ${t.menunggu_persetujuan} menunggu`,
      strategi,
    };
  };
  const A = v(a);
  const B = v(b);
  const rows: Baris[] = [
    baris("Blok berjejak (sel 1 km²)", A.g.n, B.g.n),
    baris("Prioritas 1 · kantong berulang", A.g.p1, B.g.p1),
    baris("Prioritas 2", A.g.p2, B.g.p2),
    baris("Perlu dicek (pemicu non-iklim)", A.g.cek, B.g.cek),
    baris("Dipantau", A.g.pantau, B.g.pantau),
    baris("Luas berulang P1+P2", fmtHa(A.g.ha), fmtHa(B.g.ha)),
    baris("Blok hotspot (Gi*)", A.g.hotspot, B.g.hotspot),
    baris("Rata-rata kelengkapan pengamatan", `${fmtNum(A.g.obs, 1)} thn`, `${fmtNum(B.g.obs, 1)} thn`),
    baris("Kesiapan sebelum 1 Agustus (DEMO)", A.siap, B.siap),
    baris("Tugas (DEMO)", A.tugas, B.tugas),
    baris("Strategi intervensi", A.strategi, B.strategi, <strong>{A.strategi}</strong>, <strong>{B.strategi}</strong>),
  ];
  return <Tabel judulA={a.nama} judulB={b.nama} rows={rows} />;
}

const inputCls = "h-10 rounded-control border border-line-2 bg-panel px-3 text-[14px] text-ink";
const tabCls = (on: boolean) =>
  cn("rounded-control px-3.5 py-2 text-[14px] font-medium", on ? "bg-ink text-ground" : "border border-line-2 bg-panel text-ink hover:bg-panel-2");

export default async function Banding({ searchParams }: { searchParams: Promise<{ mode?: string; a?: string; b?: string }> }) {
  const sp = await searchParams;
  const modeKab = sp.mode === "kab";

  const opsi = all<KabOpsi>(
    "select k.kab_id, k.nama from kabupaten k where exists (select 1 from blocks b where b.kab_id = k.kab_id and b.kelas != 'LAIN') order by k.nama",
  );
  const cariKab = (id: string | undefined, nama: string) => opsi.find((k) => k.kab_id === id) ?? opsi.find((k) => k.nama === nama) ?? opsi[0];

  const blokA = idBlok(sp.a, BLOK_A);
  const blokB = idBlok(sp.b, BLOK_B);
  const kabA = cariKab(sp.a, KAB_A);
  const kabB = cariKab(sp.b, KAB_B);

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-[28px] font-bold leading-8 text-ink">Bandingkan berdampingan</h1>
        <p className="max-w-[70ch] text-[15px] text-ink-2">
          Dua lokasi dengan jejak api berbeda butuh strategi berbeda. Baris yang berbeda disorot. Riwayat jejak dari MODIS–BIG 2015–2024; baris bertanda DEMO
          memakai data simulasi.
        </p>
      </header>

      <nav className="flex gap-2" aria-label="Jenis perbandingan">
        <Link href="/banding" className={tabCls(!modeKab)} aria-current={!modeKab ? "page" : undefined}>
          Dua blok
        </Link>
        <Link href="/banding?mode=kab" className={tabCls(modeKab)} aria-current={modeKab ? "page" : undefined}>
          Dua kabupaten
        </Link>
      </nav>

      <Card>
        <CardTitle className="text-[15px]">Pilih yang dibandingkan</CardTitle>
        <form method="get" className="mt-3 flex flex-wrap items-end gap-3">
          {modeKab && <input type="hidden" name="mode" value="kab" />}
          {(["a", "b"] as const).map((k, i) => (
            <label key={k} className="flex flex-col gap-1 text-[13px] text-ink-2">
              {modeKab ? `Kabupaten ${i ? "B" : "A"}` : `Nomor blok ${i ? "B" : "A"}`}
              {modeKab ? (
                <select name={k} defaultValue={(i ? kabB : kabA)?.kab_id} className={inputCls}>
                  {opsi.map((o) => (
                    <option key={o.kab_id} value={o.kab_id}>
                      {o.nama}
                    </option>
                  ))}
                </select>
              ) : (
                <input name={k} inputMode="numeric" pattern="\d{1,9}" required defaultValue={i ? blokB : blokA} className={cn(inputCls, "w-32 font-mono")} />
              )}
            </label>
          ))}
          <button type="submit" className="h-10 rounded-control bg-aksen px-4 text-[14px] font-semibold text-white hover:opacity-90">
            Bandingkan
          </button>
          <Link
            href={modeKab ? `/banding?mode=kab&a=${kabB?.kab_id}&b=${kabA?.kab_id}` : `/banding?a=${blokB}&b=${blokA}`}
            className="h-10 content-center text-[13px] text-ink-2 underline"
          >
            Tukar
          </Link>
        </form>
      </Card>

      {modeKab ? kabA && kabB && <BandingKab a={kabA} b={kabB} /> : <BandingBlok a={blokA} b={blokB} />}
    </div>
  );
}
