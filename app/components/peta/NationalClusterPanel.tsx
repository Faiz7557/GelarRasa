"use client";

import { ArrowRight } from "lucide-react";
import type { KlasterProfilRow, ThreeRegionRow } from "@/lib/cekdata";
import { fmtNum, fmtPct } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { C } from "@/components/map/style";

const WARNA_K: Record<number, string> = {
  1: C.klaster1,
  2: C.klaster2,
  3: C.klaster3,
  4: C.klaster4,
};

export function NationalClusterPanel({
  profil,
  tigaWilayah,
  onZoomIn,
}: {
  profil: KlasterProfilRow[];
  tigaWilayah: ThreeRegionRow[];
  onZoomIn: () => void;
}) {
  return (
    <section
      aria-label="Konteks Nasional Klaster 33 Provinsi"
      className="flex flex-col gap-4 rounded-card border border-line bg-panel p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-wide text-aksen">Konteks Makro Nasional (Menjawab RQ1)</p>
          <h2 className="font-display text-[20px] font-bold text-ink">
            Mengapa dari 33 Provinsi Kita Zoom-In ke Kalimantan Bagian Selatan?
          </h2>
          <p className="mt-1 max-w-3xl text-[14px] text-ink-2">
            Model <strong>Ward Agglomerative Clustering (k = 4)</strong> atas arsip GWIS 2015–2024 (konsisten penuh dengan K-Means{" "}
            <strong className="text-ink">ARI = 1,00</strong>, silhouette = 0,36) membuktikan seluruh Kalimantan &amp; Sumatera Selatan berada di{" "}
            <strong className="text-ink">Klaster 1 (Tekanan Tinggi · Kemarau Ekstrem)</strong>, sedangkan Riau berada di{" "}
            <strong className="text-ink">Klaster 4 (Pola Tersebar Non-Agu–Okt)</strong>.
          </p>
        </div>
        <Button varian="aksen" onClick={onZoomIn}>
          Zoom-In ke Gambut h29v09
          <ArrowRight size={16} aria-hidden />
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {profil.map((k) => (
          <div key={k.klaster} className="flex flex-col justify-between gap-2 rounded-control border border-line bg-panel-2/65 p-3">
            <div className="flex items-center gap-2">
              <span aria-hidden className="h-3.5 w-3.5 shrink-0 rounded-sm border border-ink/20" style={{ backgroundColor: WARNA_K[k.klaster] }} />
              <span className="font-display text-[14px] font-bold text-ink">
                K{k.klaster} · {k.n_prov} prov.
              </span>
            </div>
            <p className="text-[13px] font-medium text-ink">{k.nama_klaster}</p>
            <dl className="grid grid-cols-3 gap-1 border-t border-line pt-2 text-[12px]">
              <div>
                <dt className="text-ink-3">Median 10 thn</dt>
                <dd className="font-semibold tabular-nums text-ink">{fmtNum(Math.round(k.median_total_rb_ha))} rb ha</dd>
              </div>
              <div>
                <dt className="text-ink-3">Thn kering</dt>
                <dd className="font-semibold tabular-nums text-ink">{fmtPct(k.median_kering_pct, 0)}</dd>
              </div>
              <div>
                <dt className="text-ink-3">Agu–Okt</dt>
                <dd className="font-semibold tabular-nums text-ink">{fmtPct(k.median_agu_okt_pct, 0)}</dd>
              </div>
            </dl>
          </div>
        ))}
      </div>

      <div className="rounded-control border border-line bg-ground/60 p-3">
        <p className="mb-2 text-[12px] font-semibold text-ink-2">
          Komparasi Konsisten Arsip GWIS 2015–2024: Kalimantan Tengah vs Sumatera Selatan vs Riau (Seluruh Tutupan Lahan)
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {tigaWilayah.map((w) => (
            <div key={w.region} className="flex flex-col rounded-control bg-panel px-3 py-2 text-[13px]">
              <span className="font-display font-semibold text-ink">{w.region}</span>
              <span className="mt-0.5 text-[15px] font-bold tabular-nums text-aksen">
                {fmtNum(Math.round(w.sum_annual_ha / 1000))} rb ha-thn
              </span>
              <span className="text-[12px] text-ink-3">
                Puncak {w.peak_year} ({fmtNum(Math.round(w.max_annual_ha / 1000))} rb ha) · median {fmtNum(Math.round(w.median_annual_ha))} ha/thn
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
