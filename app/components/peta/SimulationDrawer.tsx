"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { LABEL_KELAS } from "@/lib/copy";
import { fmtNum, fmtPct } from "@/lib/format";
import { capacityPlan, type BlockLite, type Kelas } from "@/lib/rules";
import { Button } from "@/components/ui/Button";
import { DemoBadge } from "@/components/ui/DemoBadge";
import CoverageChart, { type TitikKurva } from "@/components/charts/CoverageChart";

export const N_MIN = 50;
export const N_MAKS = 600;
export const BATCH_MAKS = 50;

const URUT: Kelas[] = ["P1", "P2", "CEK", "PANTAU"];

type Hasil = { dibuat: number; dilewati: number } | { galat: string };
export type Rencana = { blocks: BlockLite[]; pctLuasBerulang: number };

/** Hitung rencana kapasitas dari N, kini mendukung filter per kabupaten (mis. khusus Pilot F0 Pulang Pisau). */
export function useRencana(blok: BlockLite[], kurva: TitikKurva[], n: number, elNino: boolean, kabId?: string): Rencana {
  const nTunda = useDeferredValue(n);
  return useMemo(() => capacityPlan([...blok], nTunda, { elNino, coverageCurve: kurva, kabId: kabId || null }), [blok, kurva, nTunda, elNino, kabId]);
}

export function SimulationDrawer({
  blok,
  kabs,
  kabId,
  onKabChange,
  kurva,
  elNino,
  onElNino,
  n,
  onN,
  rencana,
  koordinator,
}: {
  blok: BlockLite[];
  kabs: { kab_id: string; nama: string }[];
  kabId: string;
  onKabChange: (kab: string) => void;
  kurva: TitikKurva[];
  elNino: boolean;
  onElNino: (v: boolean) => void;
  n: number;
  onN: (v: number) => void;
  rencana: Rencana;
  koordinator: boolean;
}) {
  const [bekerja, setBekerja] = useState(false);
  const [hasil, setHasil] = useState<Hasil | null>(null);

  const blokLingkup = useMemo(() => (kabId ? blok.filter((b) => b.kab_id === kabId) : blok), [blok, kabId]);
  const kabNama = kabs.find((k) => k.kab_id === kabId)?.nama;

  const total = useMemo(() => {
    const t: Record<string, number> = {};
    for (const b of blokLingkup) t[b.kelas] = (t[b.kelas] ?? 0) + 1;
    return t;
  }, [blokLingkup]);
  const wajib = (total.P1 ?? 0) + (elNino ? (total.P2 ?? 0) : 0);

  const minSlider = kabId ? 10 : N_MIN;
  const maksSlider = kabId ? Math.max(20, Math.min(N_MAKS, blokLingkup.length)) : N_MAKS;
  const nEfektif = Math.min(maksSlider, Math.max(minSlider, n));

  const kurvaLingkup = useMemo<TitikKurva[]>(() => {
    if (!kabId) return kurva;
    const rank = (k: Kelas) => URUT.indexOf(k);
    const urut = [...blokLingkup].sort((a, b) => rank(a.kelas) - rank(b.kelas) || b.repeated_cells - a.repeated_cells);
    const totCells = Math.max(1, urut.reduce((s, b) => s + (b.repeated_cells ?? 0), 0));
    const step = Math.max(5, Math.round(urut.length / 16));
    const pts: TitikKurva[] = [];
    let cum = 0;
    for (let i = 0; i < urut.length; i++) {
      cum += urut[i].repeated_cells ?? 0;
      const nb = i + 1;
      if (nb % step === 0 || nb === urut.length) {
        pts.push({ n_blok: nb, pct_blok: Math.round((1000 * nb) / Math.max(1, urut.length)) / 10, pct_luas_berulang: Math.round((1000 * cum) / totCells) / 10 });
      }
    }
    return pts;
  }, [kabId, blokLingkup, kurva]);

  const jumlah = rencana.blocks.length;
  const x = rencana.pctLuasBerulang;
  const perKelas = useMemo(() => {
    const c: Record<string, number> = {};
    for (const b of rencana.blocks) c[b.kelas] = (c[b.kelas] ?? 0) + 1;
    return c;
  }, [rencana]);

  const keterangan = URUT.filter((k) => perKelas[k]).map((k) => {
    const c = perKelas[k];
    if (c === total[k]) return `semua ${LABEL_KELAS[k]} (${fmtNum(c)})`;
    return k === "P1" ? `${fmtNum(c)} dari ${fmtNum(total[k])} ${LABEL_KELAS[k]}` : `${fmtNum(c)} ${LABEL_KELAS[k]}`;
  });
  const kurang = Math.max(0, wajib - jumlah);

  async function usulkan() {
    setBekerja(true);
    setHasil(null);
    try {
      const r0 = await fetch("/api/tugas");
      const j0 = await r0.json();
      if (!r0.ok) throw new Error(j0.error ?? "Gagal membaca tugas.");
      const aktif = new Set<number>(
        (j0.data as { block_id: number; jenis: string; status: string }[])
          .filter((t) => t.jenis === "periksa" && ["usulan", "disetujui", "diperiksa", "dirawat"].includes(t.status))
          .map((t) => t.block_id),
      );
      const belum = rencana.blocks.map((b) => b.block_id).filter((id) => !aktif.has(id));
      const lewat = jumlah - belum.length;
      const batch = belum.slice(0, BATCH_MAKS);
      if (batch.length === 0) {
        setHasil({ dibuat: 0, dilewati: lewat });
        return;
      }
      const r = await fetch("/api/tugas", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ block_ids: batch, jenis: "periksa" }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Gagal membuat usulan.");
      setHasil({ dibuat: j.data.dibuat, dilewati: j.data.dilewati + lewat });
    } catch (e) {
      setHasil({ galat: e instanceof Error ? e.message : "Gagal membuat usulan." });
    } finally {
      setBekerja(false);
    }
  }

  return (
    <section id="simulasi" aria-label="Simulasi kapasitas regu" className="rounded-card border border-line bg-panel p-4 sm:p-5">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="flex min-w-0 flex-col gap-3.5">
          <label className="flex flex-col gap-1 text-[13px] font-medium text-ink-2">
            Wilayah simulasi (jendela studi / KPH kabupaten)
            <select
              value={kabId}
              onChange={(e) => {
                const nextKab = e.target.value;
                onKabChange(nextKab);
                if (nextKab && n > 160) onN(100);
                else if (!nextKab && n < N_MIN) onN(200);
              }}
              className="h-9 rounded-control border border-line-2 bg-panel px-2.5 text-[14px] font-medium text-ink"
            >
              <option value="">Seluruh jendela studi h29v09 (1.841 blok berjejak)</option>
              {kabs.map((k) => (
                <option key={k.kab_id} value={k.kab_id}>
                  {k.nama === "Pulang Pisau" ? `${k.nama} (Pilot F0 · 157 P1)` : k.nama}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center justify-between gap-3 rounded-control border border-line-2 px-3 py-2">
            <span className="text-[14px] font-medium text-ink">Kemarau ekstrem (El Niño / IOD+)?</span>
            <span className="flex items-center gap-2 text-[13px] text-ink-2">
              {elNino ? "Ya (P1+P2)" : "Tidak (P1)"}
              <input type="checkbox" role="switch" checked={elNino} onChange={(e) => onElNino(e.target.checked)} className="h-5 w-9 cursor-pointer accent-[var(--el-nino)]" />
            </span>
          </label>

          <div>
            <label htmlFor="sim-n" className="text-[14px] font-medium text-ink">
              Regu sanggup N kunjungan sebelum 1 Agustus
            </label>
            <p className="mt-1 font-display text-[38px] font-bold leading-none tabular-nums text-ink">{fmtNum(nEfektif)}</p>
            <input
              id="sim-n"
              type="range"
              min={minSlider}
              max={maksSlider}
              step={kabId ? 5 : 10}
              value={nEfektif}
              onChange={(e) => onN(Number(e.target.value))}
              className="mt-2.5 w-full cursor-pointer accent-[var(--tipe-3)]"
            />
            <div className="flex justify-between text-[12px] tabular-nums text-ink-3">
              <span>{fmtNum(minSlider)}</span>
              <span>{fmtNum(maksSlider)}</span>
            </div>
          </div>

          {koordinator && (
            <div className="flex flex-col gap-2">
              <Button varian="aksen" onClick={usulkan} disabled={bekerja || jumlah === 0}>
                {bekerja ? "Membuat usulan…" : jumlah > BATCH_MAKS ? `Usulkan ${BATCH_MAKS} tugas berikutnya` : `Usulkan ${fmtNum(jumlah)} tugas`}
              </Button>
              {hasil && (
                <p className="text-[13px] text-ink-2" role="status">
                  {"galat" in hasil ? (
                    hasil.galat
                  ) : (
                    <>
                      <span className="tabular-nums">{fmtNum(hasil.dibuat)}</span> dibuat, <span className="tabular-nums">{fmtNum(hasil.dilewati)}</span> dilewati <DemoBadge className="align-middle" />{" "}
                      <Link href="/tugas?status=usulan" className="font-medium text-ink underline underline-offset-2">
                        Lihat usulan di Tugas
                      </Link>
                    </>
                  )}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <p className="text-[16px] leading-6 text-ink" aria-live="polite">
            <strong className="tabular-nums">{fmtNum(jumlah)}</strong> kunjungan{kabNama ? ` di ${kabNama}` : ""} menyentuh{" "}
            <strong className="tabular-nums">{fmtPct(x)}</strong> luas berulang {kabNama ? `kabupaten ini` : "2015–2024"}
          </p>
          <p className="text-[13px] leading-5 text-ink-2">
            Tercakup: {keterangan.join(" + ") || "belum ada"}.{" "}
            <span className="text-ink-3">
              Wajib {elNino ? "Prioritas 1 + 2" : "Prioritas 1"}: {fmtNum(wajib)} blok
              {kurang > 0 ? `, ${fmtNum(kurang)} blok belum tercakup.` : ", seluruh blok wajib tercakup."}
            </span>
          </p>
          <CoverageChart kurva={kurvaLingkup} n={jumlah} y={x} xMaks={maksSlider} />
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ink-3">
            <span className="flex items-center gap-1.5">
              <span className="h-[2.5px] w-5 rounded bg-tipe-3" /> TABAT (urut prioritas)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-5 border-t-[1.5px] border-dashed border-ink-3" /> Ekspektasi pilihan acak
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
