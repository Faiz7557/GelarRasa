"use client";

import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Box, Globe2, Map as MapIcon, Search, SlidersHorizontal } from "lucide-react";
import { fmtNum } from "@/lib/format";
import { PESAN_KOSONG, RESET_FILTER } from "@/lib/copy";
import type { BlockLite } from "@/lib/rules";
import type { KlasterProfilRow, ThreeRegionRow } from "@/lib/cekdata";
import type { TitikKurva } from "@/components/charts/CoverageChart";
import { Button } from "@/components/ui/Button";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import BlockMap from "@/components/map/BlockMap";
import { Legend } from "@/components/map/Legend";
import { BlockList } from "./BlockList";
import { BlockPopover } from "./BlockPopover";
import { Filters } from "./Filters";
import { NationalClusterPanel } from "./NationalClusterPanel";
import { SimulationDrawer, useRencana } from "./SimulationDrawer";
import { YearScrubber } from "./YearScrubber";
import type { BlokPeta, FilterPeta } from "./types";

const KOSONG: FilterPeta = { kelas: [], kab: "", kurang4: false, status: [] };

function keQuery(f: FilterPeta, sim: boolean, d3: boolean, nas: boolean) {
  const q = new URLSearchParams();
  if (nas) q.set("nasional", "1");
  if (d3) q.set("tampil", "3d");
  if (sim) q.set("sim", "1");
  if (f.kelas.length) q.set("kelas", f.kelas.join(","));
  if (f.kab) q.set("kab", f.kab);
  if (f.kurang4) q.set("kurang4", "1");
  if (f.status.length) q.set("status", f.status.join(","));
  const s = q.toString();
  return s ? `?${s}` : window.location.pathname;
}

export function PetaView({
  blok,
  kabs,
  awal,
  rencanaBlok,
  kurva,
  koordinator,
  simAwal,
  nasionalAwal = false,
  klasterNasional,
}: {
  blok: BlokPeta[];
  kabs: { kab_id: string; nama: string }[];
  awal: FilterPeta;
  rencanaBlok: BlockLite[];
  kurva: TitikKurva[];
  koordinator: boolean;
  simAwal: boolean;
  nasionalAwal?: boolean;
  klasterNasional: { profil: KlasterProfilRow[]; tigaWilayah: ThreeRegionRow[] };
}) {
  const sp = useSearchParams();
  const [f, setF] = useState<FilterPeta>(awal);
  const [cari, setCari] = useState("");
  const [tahunPilih, setTahunPilih] = useState<number[]>([]);
  const [modeIrisan, setModeIrisan] = useState<"all" | "any">("all");
  const [sel, setSel] = useState<number | null>(null);
  const [sim, setSim] = useState(simAwal);
  const [d3, setD3] = useState(sp.get("tampil") === "3d");
  const [nas, setNas] = useState(nasionalAwal || sp.get("nasional") === "1");
  const [elNino, setElNino] = useState(false);
  const [n, setN] = useState(awal.kab ? 100 : 200);
  const rencana = useRencana(rencanaBlok, kurva, n, elNino, f.kab);

  const ubah = useCallback(
    (nf: FilterPeta) => {
      setF(nf);
      window.history.replaceState(null, "", keQuery(nf, sim, d3, nas));
    },
    [sim, d3, nas],
  );
  const bukaSim = () => {
    const next = !sim;
    if (next && nas) setNas(false);
    setSim(next);
    window.history.replaceState(null, "", keQuery(f, next, d3, false));
  };
  const ubah3d = () => {
    const next = !d3;
    if (next && nas) setNas(false);
    setD3(next);
    window.history.replaceState(null, "", keQuery(f, sim, next, false));
  };
  const ubahNas = (next: boolean) => {
    setNas(next);
    if (next) {
      setSim(false);
      setD3(false);
      setSel(null);
    }
    window.history.replaceState(null, "", keQuery(f, false, false, next));
  };

  const blokById = useMemo(() => new Map(blok.map((b) => [b.block_id, b])), [blok]);
  const pulpisId = useMemo(() => kabs.find((k) => k.nama === "Pulang Pisau")?.kab_id ?? "", [kabs]);

  const hasil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    const maskPilih = tahunPilih.reduce((acc, y) => acc | (1 << (y - 2015)), 0);
    const matchTahun = (b: BlokPeta) => {
      if (maskPilih === 0) return true;
      const ym = b.ym ?? 0;
      return modeIrisan === "all" ? (ym & maskPilih) === maskPilih : (ym & maskPilih) !== 0;
    };
    const matchCari = (b: BlokPeta) => !q || String(b.block_id).includes(q) || b.kab.toLowerCase().includes(q);
    if (sim) {
      return rencana.blocks
        .map((b) => blokById.get(b.block_id))
        .filter((b): b is BlokPeta => !!b && matchCari(b) && matchTahun(b));
    }
    const kabNama = kabs.find((k) => k.kab_id === f.kab)?.nama;
    return blok.filter(
      (b) =>
        matchCari(b) &&
        matchTahun(b) &&
        (!f.kelas.length || f.kelas.includes(b.kelas)) &&
        (!kabNama || b.kab === kabNama) &&
        (!f.status.length || f.status.includes(b.status)) &&
        (!f.kurang4 || b.full_obs_years < 4),
    );
  }, [blok, kabs, f, sim, rencana, blokById, cari, tahunPilih, modeIrisan]);

  const ids = useMemo(() => new Set(hasil.map((b) => b.block_id)), [hasil]);
  const filter = useMemo(() => ({ ids }), [ids]);
  const terpilih = useMemo(() => blok.find((b) => b.block_id === sel) ?? null, [blok, sel]);
  const reset = () => {
    setCari("");
    setTahunPilih([]);
    ubah(KOSONG);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Baris alat: preset cepat kiri, aksi peta kanan; filter selebar penuh di bawahnya (tidak berbagi baris = tidak ada ruang kosong). */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {!nas && !sim && pulpisId ? (
          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            <span className="text-ink-3">Preset cepat:</span>
            <button
              type="button"
              onClick={() => ubah({ ...f, kab: f.kab === pulpisId ? "" : pulpisId, kelas: ["P1"] })}
              className="rounded-full border border-line-2 bg-panel px-2.5 py-1 font-medium text-ink hover:bg-panel-2"
            >
              Pilot F0: Pulang Pisau (157 P1)
            </button>
            <button
              type="button"
              onClick={() => ubah({ ...f, status: ["intervensi"] })}
              className="rounded-full border border-line-2 bg-panel px-2.5 py-1 font-medium text-ink hover:bg-panel-2"
            >
              TMAT &gt;40 cm / Tabat Rusak
            </button>
            <button
              type="button"
              onClick={() => ubah({ ...f, kelas: ["P1", "P2"], kurang4: true })}
              className="rounded-full border border-line-2 bg-panel px-2.5 py-1 font-medium text-ink hover:bg-panel-2"
            >
              Prioritas Pengamatan &lt;4 Tahun
            </button>
          </div>
        ) : (
          <span />
        )}
        <div className="flex flex-wrap gap-2">
          <Button varian={nas ? "primer" : "sekunder"} aria-pressed={nas} onClick={() => ubahNas(!nas)}>
            <Globe2 size={16} strokeWidth={1.75} aria-hidden />
            {nas ? "Peta Blok Gambut" : "Klaster 33 Provinsi"}
          </Button>
          <Button varian="sekunder" aria-pressed={d3} disabled={nas} onClick={ubah3d}>
            {d3 ? <MapIcon size={16} strokeWidth={1.75} aria-hidden /> : <Box size={16} strokeWidth={1.75} aria-hidden />}
            {d3 ? "Tampilan 2D" : "Tampilan 3D"}
          </Button>
          <Button varian={sim ? "primer" : "sekunder"} aria-expanded={sim} aria-controls="simulasi" onClick={bukaSim}>
            <SlidersHorizontal size={16} strokeWidth={1.75} aria-hidden /> Simulasi Regu
          </Button>
        </div>
      </div>

      {nas ? (
        <p className="rounded-card border border-line bg-panel px-4 py-3 text-[13px] text-ink-2">
          Menampilkan <strong>Konteks Makro 33 Provinsi Indonesia</strong> (GWIS 2015–2024). Klik provinsi di Kalimantan atau tombol Zoom-In untuk kembali ke level blok gambut.
        </p>
      ) : sim ? (
        <p className="rounded-card border border-line bg-panel px-4 py-3 text-[13px] text-ink-2">
          Peta dan daftar menampilkan blok teratas hasil simulasi kapasitas regu (dapat disaring per kabupaten di dalam panel Simulasi).
        </p>
      ) : (
        <Filters nilai={f} kabs={kabs} onChange={ubah} onReset={reset} />
      )}

      {!nas && (
        <YearScrubber
          tahunPilih={tahunPilih}
          modeIrisan={modeIrisan}
          onChange={setTahunPilih}
          onModeChange={setModeIrisan}
        />
      )}

      {nas && <NationalClusterPanel profil={klasterNasional.profil} tigaWilayah={klasterNasional.tigaWilayah} onZoomIn={() => ubahNas(false)} />}

      {sim && !nas && (
        <SimulationDrawer
          blok={rencanaBlok}
          kabs={kabs}
          kabId={f.kab}
          onKabChange={(kabBaru) => ubah({ ...f, kab: kabBaru })}
          kurva={kurva}
          elNino={elNino}
          onElNino={setElNino}
          n={n}
          onN={setN}
          rencana={rencana}
          koordinator={koordinator}
        />
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
        <div className="relative [--peta-h:360px] lg:[--peta-h:640px]">
          <BlockMap filter={filter} highlightId={sel} onBlockClick={setSel} view3d={d3} nasional={nas} onNasionalChange={ubahNas} height="var(--peta-h)" />
          {terpilih && !nas && <BlockPopover blok={terpilih} onClose={() => setSel(null)} className="absolute bottom-8 left-3 z-20" />}
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          {!nas && (
            <section className="overflow-hidden rounded-card border border-line bg-panel" aria-label="Daftar blok">
              <div className="flex flex-col gap-2 border-b border-line px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[14px] font-medium text-ink" aria-live="polite">
                    <span className="tabular-nums">{fmtNum(hasil.length)}</span> blok
                  </p>
                  <span className="flex items-center gap-1.5 text-[12px] text-ink-3">
                    status <DemoBadge />
                  </span>
                </div>
                <label className="relative block">
                  <Search size={14} className="pointer-events-none absolute left-2.5 top-2.5 text-ink-3" aria-hidden />
                  <input
                    type="search"
                    value={cari}
                    onChange={(e) => setCari(e.target.value)}
                    placeholder="Cari nomor blok atau kabupaten…"
                    aria-label="Cari nomor blok atau kabupaten"
                    className="h-8 w-full rounded-control border border-line-2 bg-ground/60 pl-8 pr-2.5 text-[13px] text-ink placeholder:text-ink-3"
                  />
                </label>
              </div>
              {hasil.length === 0 ? (
                <EmptyState className="m-4" pesan={PESAN_KOSONG.peta} aksi={<Button onClick={reset}>{RESET_FILTER}</Button>} />
              ) : (
                <BlockList rows={hasil} selectedId={sel} onSelect={setSel} className="h-[320px] lg:h-[290px]" />
              )}
            </section>
          )}
          <Legend view3d={d3} nasional={nas} />
        </div>
      </div>
    </div>
  );
}
