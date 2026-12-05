import Link from "next/link";
import { ArrowRight, Compass, Flame, MapPin } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getMeta, getReplay, getRingkasan } from "@/lib/data";
import { PESAN_KOSONG } from "@/lib/copy";
import { fmtNum, fmtPct, fmtTanggal } from "@/lib/format";
import { Card, CardTitle } from "@/components/ui/Card";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ReadinessRing } from "@/components/hero/ReadinessRing";
import { HeroCountdown } from "@/components/hero/HeroCountdown";
import { ElNinoToggle } from "@/components/hero/ElNinoToggle";
import { HeroKabupaten } from "@/components/hero/HeroKabupaten";
import { UrusDulu } from "@/components/hero/UrusDulu";
import { AiSummary } from "@/components/hero/AiSummary";
import { heroHref } from "@/components/hero/href";

export const dynamic = "force-dynamic";

export default async function Kesiapan({ searchParams }: { searchParams: Promise<{ elnino?: string; kab?: string; peta3d?: string }> }) {
  const sp = await searchParams;
  const elNino = sp.elnino === "1";
  const persona = await getSession();
  const semua = getRingkasan({ elNino });
  const kab = semua.per_kabupaten.some((k) => k.kab_id === sp.kab) ? sp.kab! : null;
  const r = kab ? getRingkasan({ elNino, kab }) : semua;
  const { kesiapan: k, rincian_kesiapan: rc, tugas } = r;
  const m = getMeta();
  const replay = getReplay().skenario as { skenario: string; pct_tangkap_2023: number }[];
  const pctReplay = (s: string) => {
    const v = replay.find((x) => x.skenario === s)?.pct_tangkap_2023;
    return v == null ? "-" : fmtPct(v);
  };
  const kosong = rc.diperiksa === 0 && k.siap === 0;
  const pulpisId = semua.per_kabupaten.find((x) => x.nama === "Pulang Pisau")?.kab_id ?? null;

  const syarat = [
    { label: "Diperiksa lapangan", nilai: rc.diperiksa, sub: "kunjungan tercatat", cls: "bg-panel-2" },
    { label: "Perlu intervensi", nilai: rc.perlu_intervensi, sub: "TMAT >40 cm / sekat rusak", cls: "bg-telat-soft/75" },
    { label: "Hidrologi aman", nilai: rc.air_aman, sub: "TMAT <=40 cm & sekat baik", cls: "bg-siap-soft/75" },
    { label: "Siap terbukti", nilai: rc.terbukti, sub: "terverifikasi pra-1 Agu", cls: "bg-panel-2" },
  ] as const;

  const ringkas = [
    ["Terlambat", tugas.terlambat, "/tugas?urgensi=terlambat"],
    ["Minggu ini", tugas.minggu_ini, "/tugas?urgensi=minggu_ini"],
    ["Menunggu persetujuan", tugas.menunggu_persetujuan, "/tugas?status=usulan"],
  ] as const;

  return (
    <div className="flex flex-col gap-5">
      {/* Pintasan skenario 1-klik untuk navigasi intuitif juri & koordinator */}
      <nav aria-label="Pintasan skenario utama" className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="font-medium text-ink-3">Fokus cepat:</span>
        {pulpisId && (
          <Link
            href={heroHref({ elnino: elNino, kab: kab === pulpisId ? null : pulpisId })}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-line-2 bg-panel px-3 py-1 font-medium text-ink hover:bg-panel-2"
          >
            <Compass size={14} className="text-aksen" aria-hidden />
            Pilot F0: Pulang Pisau (157 P1 · 43,9%)
          </Link>
        )}
        <Link
          href="/blok/50980"
          className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-line-2 bg-panel px-3 py-1 font-medium text-ink hover:bg-panel-2"
        >
          <MapPin size={14} className="text-aksen" aria-hidden />
          Contoh Kartu Nyata: Blok #50980
        </Link>
        <Link
          href="/peta?status=intervensi"
          className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-line-2 bg-panel px-3 py-1 font-medium text-ink hover:bg-panel-2"
        >
          <Flame size={14} className="text-aksen" aria-hidden />
          Blok Kering / Tabat Rusak ({fmtNum(semua.rincian_kesiapan.perlu_intervensi)})
        </Link>
      </nav>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <header className="flex flex-col gap-2.5">
            <h1 className="font-display text-[28px] font-semibold leading-9 underline decoration-sorot decoration-[3px] underline-offset-8">
              Siap sebelum 1 Agustus?
            </h1>
            <HeroCountdown hari={r.hari_menuju_tenggat} />
            <p className="text-[13px] text-ink-3">
              Acuan simulasi {fmtTanggal(m.as_of)} · tenggat {fmtTanggal(m.deadline)} (95,5% luas terbakar jatuh pada Agu–Okt)
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <ElNinoToggle aktif={elNino} kab={kab} peta3d={false} />
              {persona?.id === "koordinator" && <AiSummary elNino={elNino} kab={kab} />}
            </div>
          </header>

          <Card>
            <Link href="/tugas" className="flex flex-col gap-4 rounded-control">
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Kesiapan hidrologis & verifikasi blok</CardTitle>
                <DemoBadge />
              </div>
              <div className="flex flex-wrap items-center gap-5">
                <ReadinessRing pct={k.pct} />
                <div>
                  <p className="text-[18px] font-medium tabular-nums">
                    {fmtNum(k.siap)} dari {fmtNum(k.wajib)} blok prioritas siap
                  </p>
                  <p className="text-[13px] text-ink-3">
                    {elNino ? "Prioritas 1 + 2 (kemarau ekstrem)" : "Prioritas 1 (Kantong Berulang ∩ Hotspot Gi*)"} · syarat: TMAT &le; 40 cm, sekat baik, bukti sah
                  </p>
                </div>
              </div>
              {kosong ? (
                <EmptyState pesan={PESAN_KOSONG.kesiapan} />
              ) : (
                <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {syarat.map((s) => (
                    <div key={s.label} className={`rounded-control p-2.5 ${s.cls}`}>
                      <dt className="text-[12px] font-medium text-ink-2">{s.label}</dt>
                      <dd className="mt-0.5 font-display text-[21px] font-semibold tabular-nums text-ink">
                        {fmtNum(s.nilai)}
                        <span className="text-[12px] font-normal text-ink-3">/{fmtNum(k.wajib)}</span>
                      </dd>
                      <p className="text-[11px] leading-4 text-ink-3">{s.sub}</p>
                    </div>
                  ))}
                </dl>
              )}
            </Link>
          </Card>

          <Card>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <CardTitle>Tindak lanjut tugas</CardTitle>
            </div>
            <ul className="grid grid-cols-3 gap-2.5">
              {ringkas.map(([l, n, href]) => (
                <li key={l}>
                  <Link href={href} className="flex h-full flex-col rounded-control bg-panel-2 p-3 hover:bg-line">
                    <span className="font-display text-[26px] font-semibold tabular-nums">{fmtNum(n)}</span>
                    <span className="text-[12px] text-ink-2">{l}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <HeroKabupaten stats={semua.per_kabupaten} kab={kab} elnino={elNino} />
      </div>

      <Card>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Urus ini dulu</CardTitle>
            <p className="text-[13px] text-ink-3">5 blok prioritas paling mendesak (terlambat / TMAT &gt; 40 cm / belum diperiksa)</p>
          </div>
          <Link href="/peta?sim=1" className="text-[13px] font-medium text-aksen underline underline-offset-2">
            Simulasikan kapasitas regu &rarr;
          </Link>
        </div>
        {r.urus_dulu.length === 0 ? (
          <EmptyState pesan="Tidak ada blok yang perlu diurus untuk saringan ini." />
        ) : (
          <UrusDulu baris={r.urus_dulu} bisaBuat={persona?.id === "koordinator" || persona?.id === "kampus"} />
        )}
      </Card>

      <p>
        <Link href="/bukti" className="inline-flex min-h-10 flex-wrap items-center gap-2 font-medium text-ink underline">
          Kenapa kantong ini didahulukan?
          <span className="font-normal text-ink-2">
            Uji Mundur 2023 &amp; 2019: 5,4&times; pilihan acak pada P1 ({pctReplay("berulang_2015_22")} vs {pctReplay("acak")} pada blok berulang) + lolos 4 uji ketahanan
          </span>
          <ArrowRight size={16} aria-hidden />
        </Link>
      </p>
    </div>
  );
}
