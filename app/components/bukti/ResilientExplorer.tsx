"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import type { QaRow, YearOverlapRow } from "@/lib/cekdata";
import { cn } from "@/lib/cn";
import { fmtNum, fmtPct } from "@/lib/format";
import { Card, CardTitle } from "@/components/ui/Card";

export interface FunnelNumbers {
  totalMaskHa: number;
  luasUnikHa: number;
  luasBerulangHa: number;
  bagianBerulangPct: number;
  jumlahTahunanHa: number;
  surplusHaThn: number;
  blokBerulangHa: number;
  hotspotBerulangHa: number;
  hotspotPctLuas: number;
  pulpisBerulangHa: number;
  pulpisP1Blok: number;
  pulpisP1Pct: number;
  moranI: number;
  rasioAcak: number;
  pToroidal: number;
  intiRasio: number;
  klasterSil: number;
  klasterAri: number;
}

export function ResilientExplorer({
  funnel: f,
  qa,
  overlaps,
}: {
  funnel: FunnelNumbers;
  qa: QaRow[];
  overlaps: YearOverlapRow[];
}) {
  const [qaIdx, setQaIdx] = useState(0);
  const [maskMode, setMaskMode] = useState<"organik" | "campuran">("organik");

  const qaAktif = qa[qaIdx] ?? qa[0];
  const topPairs = overlaps.filter((o) => o.mask_mode === maskMode).slice(0, 6);
  const maksPairHa = Math.max(1, topPairs[0]?.overlap_ha ?? 1);

  return (
    <div id="ketahanan" className="scroll-mt-24 flex flex-col gap-4">
      {/* RQ2: Rekonsiliasi Luas Unik vs Hektare-Tahun & Corong Konsentrasi */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wide text-aksen">Rekonsiliasi Spasial &amp; Corong Prioritas (Menjawab RQ2)</p>
            <CardTitle>Membedakan Luas Unik Pernah Terbakar, Luas Berulang (&ge;2 Tahun), dan Hektare-Tahun</CardTitle>
          </div>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-control border border-line bg-panel-2/60 p-3.5">
            <div>
              <div className="flex justify-between text-[13px]">
                <span className="font-medium text-ink">Akumulasi luas tahunan (dihitung tiap tahun)</span>
                <strong className="tabular-nums text-ink">{fmtNum(Math.round(f.jumlahTahunanHa))} ha-tahun</strong>
              </div>
              <div className="mt-1.5 flex h-6 overflow-hidden rounded-control bg-ground">
                <span style={{ width: "74.5%" }} className="bg-tipe-1/80" />
                <span style={{ width: "25.5%" }} className="border-l-2 border-dashed border-aksen bg-sorot/45" />
              </div>
              <p className="mt-1 text-[12px] text-ink-3">
                Surplus <strong className="text-aksen">+{fmtNum(Math.round(f.surplusHaThn))} ha-tahun</strong> timbul karena lokasi yang sama terbakar 2–5&times;.
              </p>
            </div>

            <div>
              <div className="flex justify-between text-[13px]">
                <span className="font-medium text-ink">Luas unik pernah berjejak (&ge;1 tahun)</span>
                <strong className="tabular-nums text-ink">{fmtNum(Math.round(f.luasUnikHa))} ha</strong>
              </div>
              <div className="mt-1.5 flex h-6 overflow-hidden rounded-control bg-tipe-1/40">
                <span
                  style={{ width: `${f.bagianBerulangPct}%` }}
                  className="flex items-center justify-center bg-tipe-3 text-[11px] font-bold text-white"
                >
                  {fmtPct(f.bagianBerulangPct)}
                </span>
              </div>
              <p className="mt-1 text-[12px] text-ink-2">
                <strong className="text-ink">{fmtNum(Math.round(f.luasBerulangHa))} ha ({fmtPct(f.bagianBerulangPct)})</strong> terbukti terbakar pada sedikitnya dua tahun berbeda (CI 95% bootstrap blok: 23,4%–33,0%).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2">
            <div className="rounded-control border border-line bg-panel-2 p-3">
              <p className="text-[12px] text-ink-3">1. Mask Gambut h29v09</p>
              <p className="mt-0.5 font-display text-[20px] font-bold tabular-nums text-ink">{fmtNum(Math.round(f.totalMaskHa / 1000))} rb ha</p>
              <p className="text-[11px] text-ink-3">138.833 sel MODIS</p>
            </div>
            <div className="rounded-control border border-line bg-panel-2 p-3">
              <p className="text-[12px] text-ink-3">2. Dalam 5.633 Blok 5&times;5</p>
              <p className="mt-0.5 font-display text-[20px] font-bold tabular-nums text-ink">{fmtNum(Math.round(f.blokBerulangHa))} ha</p>
              <p className="text-[11px] text-ink-3">91,7% dari luas berulang</p>
            </div>
            <div className="rounded-control border border-line bg-panel-2 p-3">
              <p className="text-[12px] text-ink-3">3. Di 462 Hotspot Gi* (8,2%)</p>
              <p className="mt-0.5 font-display text-[20px] font-bold tabular-nums text-aksen">{fmtPct(f.hotspotPctLuas)}</p>
              <p className="text-[11px] text-ink-3">{fmtNum(Math.round(f.hotspotBerulangHa))} ha terkonsentrasi</p>
            </div>
            <div className="rounded-control border border-sorot bg-sorot/15 p-3">
              <p className="text-[12px] font-medium text-ink">4. Pilot F0 Pulang Pisau</p>
              <p className="mt-0.5 font-display text-[20px] font-bold tabular-nums text-ink">{fmtNum(f.pulpisP1Blok)} P1 ({fmtPct(f.pulpisP1Pct)})</p>
              <p className="text-[11px] text-ink-2">{fmtNum(Math.round(f.pulpisBerulangHa))} ha berulang</p>
            </div>
          </div>
        </div>
      </Card>

      {/* RQ3: Pasangan Tahun Beririsan + Sensitivitas Mask & QA */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-wide text-aksen">Tumpang-Tindih Antar-Tahun &amp; Mask (RQ3)</p>
              <CardTitle>Pasangan Tahun yang Paling Banyak Berbagi Lokasi Positif</CardTitle>
            </div>
            <div role="group" aria-label="Pilih definisi mask tanah gambut" className="flex gap-1 text-[12px]">
              {(
                [
                  ["organik", "Organik murni (BIG)"],
                  ["campuran", "+ Asosiasi mineral"],
                ] as const
              ).map(([m, lbl]) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={maskMode === m}
                  onClick={() => setMaskMode(m)}
                  className={cn(
                    "rounded-full px-2.5 py-1 font-medium transition-colors",
                    maskMode === m ? "bg-ink text-white" : "border border-line-2 bg-panel-2 text-ink-2 hover:text-ink",
                  )}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <ul className="flex flex-col gap-2">
            {topPairs.map((p) => (
              <li key={`${p.year_1}-${p.year_2}`} className="flex flex-col gap-1">
                <div className="flex justify-between text-[13px]">
                  <span className="font-mono font-semibold text-ink">
                    {p.year_1} &cap; {p.year_2}
                  </span>
                  <span className="tabular-nums text-ink-2">
                    <strong className="text-ink">{fmtNum(Math.round(p.overlap_ha))} ha</strong> ({fmtNum(p.overlap_cells)} sel)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-panel-2">
                  <div className="h-full rounded-full bg-tipe-3 transition-all" style={{ width: `${(p.overlap_ha / maksPairHa) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <p className="text-[12px] text-ink-3">
            Tiga tahun kemarau ekstrem (2015, 2019 IOD+, 2023) mendominasi irisan lokasi positif. Perluasan mask ke asosiasi organik–mineral menggeser proporsi berulang kurang dari 0,1 poin persen (28,11% &rarr; 28,17%).
          </p>
        </Card>

        <Card className="flex flex-col gap-3">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wide text-aksen">Uji Sensitivitas Kualitas Pengamatan (RQ3)</p>
            <CardTitle>Bagaimana Jika Aturan QA &amp; Kelengkapan Satelit Diubah?</CardTitle>
          </div>

          <div role="tablist" aria-label="Pilih aturan QA MODIS" className="grid grid-cols-2 gap-1.5 text-[12px]">
            {qa.map((r, i) => (
              <button
                key={r.id}
                type="button"
                role="tab"
                aria-selected={qaIdx === i}
                onClick={() => setQaIdx(i)}
                className={cn(
                  "rounded-control border px-2.5 py-2 text-left font-medium transition-colors",
                  qaIdx === i ? "border-ink bg-ink text-white" : "border-line-2 bg-panel-2 text-ink-2 hover:text-ink",
                )}
              >
                {r.definisi_qa}
              </button>
            ))}
          </div>

          {qaAktif && (
            <dl className="grid grid-cols-3 gap-2 rounded-control border border-line bg-panel-2 p-3 text-center">
              <div>
                <dt className="text-[11px] text-ink-3">Porsi berulang</dt>
                <dd className="font-display text-[22px] font-bold tabular-nums text-aksen">{fmtPct(qaAktif.bagian_berulang_pct, 2)}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-ink-3">Lengkap 10/10 thn</dt>
                <dd className="font-display text-[22px] font-bold tabular-nums text-ink">{fmtPct(qaAktif.mask_lengkap_10_tahun_pct, 2)}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-ink-3">Bulan valid/thn</dt>
                <dd className="font-display text-[22px] font-bold tabular-nums text-ink">{fmtNum(qaAktif.rerata_bulan_valid, 2)}/12</dd>
              </div>
            </dl>
          )}

          <div className="grid grid-cols-2 gap-2 pt-1 text-[12px]">
            <div className="flex items-start gap-2 rounded-control bg-ground/70 p-2.5">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-siap-ink" aria-hidden />
              <span>
                <strong className="text-ink">Toroidal {fmtNum(f.rasioAcak, 2)}&times; acak</strong> (p = {fmtNum(f.pToroidal, 3)}; Moran&apos;s I = {fmtNum(f.moranI, 2)})
              </span>
            </div>
            <div className="flex items-start gap-2 rounded-control bg-ground/70 p-2.5">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-siap-ink" aria-hidden />
              <span>
                <strong className="text-ink">Inti 3&times;3: {fmtNum(f.intiRasio, 2)}&times; acak</strong> &amp; klaster bebas bias ARI = {fmtNum(f.klasterAri, 2)} (sil. {fmtNum(f.klasterSil, 2)})
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
