"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Globe2, X } from "lucide-react";
import KabupatenMap from "@/components/map/KabupatenMap";
import type { KabStat } from "@/components/map/style";
import { cn } from "@/lib/cn";
import { fmtNum, fmtPct } from "@/lib/format";
import { heroHref } from "./href";

/** Peta kabupaten 2D bersih + tab urut Beban Terbesar (Pulang Pisau #1) vs % Kesiapan Terendah (Sukamara #1). */
export function HeroKabupaten({ stats, kab, elnino }: { stats: KabStat[]; kab: string | null; elnino: boolean }) {
  const router = useRouter();
  const [urut, setUrut] = useState<"beban" | "pct">("beban");
  const href = (kabBaru: string | null) => heroHref({ elnino, kab: kabBaru, peta3d: false });
  const pilih = (id: string) => router.push(href(id === kab ? null : id), { scroll: false });
  const nama = stats.find((s) => s.kab_id === kab)?.nama;

  const kandidat = stats.filter((s) => (s as KabStat & { fokus?: boolean }).fokus !== false && s.wajib >= 5);
  const daftar = [...kandidat]
    .sort((a, b) => (urut === "beban" ? b.belum - a.belum || a.pct - b.pct : a.pct - b.pct || b.belum - a.belum))
    .slice(0, 5);

  return (
    <div className="flex flex-col gap-3">
      {kab && (
        <p className="flex flex-wrap items-center gap-2 text-[14px]">
          <span className="rounded-full bg-panel-2 px-3 py-1 font-medium">Filter Kabupaten: {nama ?? kab}</span>
          <Link href={href(null)} scroll={false} className="inline-flex items-center gap-1 text-ink-2 underline">
            <X size={14} aria-hidden /> tampilkan semua
          </Link>
        </p>
      )}
      {/* Tautan klaster di luar peta: di dalam peta ia menimpa tombol peta di layar sempit. */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[13px] font-medium text-ink-2">Kesiapan per kabupaten · klik untuk menyaring</h3>
        <Link href="/peta?nasional=1" className="kaca inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium text-ink hover:bg-panel">
          <Globe2 size={14} aria-hidden />
          Klaster 33 Provinsi
        </Link>
      </div>
      <div className="relative h-[300px] overflow-hidden rounded-card lg:h-[380px]">
        <KabupatenMap kabStats={stats} onKabClick={pilih} height="100%" view3d={false} />
      </div>
      <div>
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[13px] font-medium text-ink-2">Fokus kabupaten prioritas</h3>
          <div role="tablist" aria-label="Urutan kabupaten" className="flex gap-1 text-[12px]">
            <button
              type="button"
              role="tab"
              aria-selected={urut === "beban"}
              onClick={() => setUrut("beban")}
              className={cn(
                "rounded-full px-2.5 py-0.5 font-medium transition-colors",
                urut === "beban" ? "bg-ink text-white" : "border border-line bg-panel text-ink-2 hover:text-ink",
              )}
            >
              Beban terbesar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={urut === "pct"}
              onClick={() => setUrut("pct")}
              className={cn(
                "rounded-full px-2.5 py-0.5 font-medium transition-colors",
                urut === "pct" ? "bg-ink text-white" : "border border-line bg-panel text-ink-2 hover:text-ink",
              )}
            >
              % terendah
            </button>
          </div>
        </div>
        <ul className="divide-y divide-line rounded-card border border-line bg-panel">
          {daftar.map((s) => (
            <li key={s.kab_id}>
              <button
                type="button"
                onClick={() => pilih(s.kab_id)}
                aria-pressed={s.kab_id === kab}
                className="flex min-h-10 w-full items-center justify-between gap-3 px-3 py-2 text-left text-[14px] hover:bg-panel-2 aria-pressed:bg-panel-2"
              >
                <span className="flex items-center gap-2 font-medium text-ink">
                  {s.nama}
                  {s.nama === "Pulang Pisau" && (
                    <span className="rounded-full bg-sorot/25 px-2 py-0.5 text-[11px] font-semibold text-ink">Pilot F0 · 43,9% P1</span>
                  )}
                </span>
                <span className="tabular-nums text-ink-2">
                  <strong className="font-semibold text-ink">{fmtNum(s.belum)}</strong>/{fmtNum(s.wajib)} belum siap · {fmtPct(s.pct)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
