"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, MessageCircle } from "lucide-react";
import { LABEL_STATUS_TUGAS, PESAN_GALAT, PESAN_KOSONG } from "@/lib/copy";
import { cn } from "@/lib/cn";
import { PEOPLE, PERSONA_LIST, type PersonaId } from "@/lib/people";
import type { Peran, StatusTugas } from "@/lib/rules";
import { buildWaBatchLink } from "@/lib/wa";
import { ApproveDialog } from "./ApproveDialog";
import { ProofDialog } from "./ProofDialog";
import { RejectDialog } from "./RejectDialog";
import { TaskCard, type AksiKartu } from "./TaskCard";
import type { Bukti, TugasKartu } from "./types";
import { Button } from "@/components/ui/Button";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { Dialog } from "@/components/ui/Dialog";

const KOLOM: StatusTugas[] = ["usulan", "disetujui", "diperiksa", "dirawat", "terbukti"];

export function TaskBoard({
  tugas,
  peran,
  baseUrl,
  bukti,
  statusAwal,
}: {
  tugas: TugasKartu[];
  peran: Peran;
  baseUrl: string;
  bukti: Record<number, Bukti>;
  statusAwal?: StatusTugas;
}) {
  const router = useRouter();
  const [aktif, setAktif] = useState<StatusTugas>(statusAwal && KOLOM.includes(statusAwal) ? statusAwal : "usulan");
  const [dlg, setDlg] = useState<{ aksi: AksiKartu; t: TugasKartu } | null>(null);
  const [dlgMassal, setDlgMassal] = useState(false);
  const [pemilikMassal, setPemilikMassal] = useState<PersonaId>("regu");
  const [waMassal, setWaMassal] = useState<{ url: string; n: number; nama: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  const by = (s: StatusTugas) => tugas.filter((t) => t.status === s);
  const tutup = () => {
    setDlg(null);
    setGalat(null);
  };

  async function patch(t: TugasKartu, body: Record<string, unknown>) {
    setBusy(true);
    setGalat(null);
    try {
      const r = await fetch(`/api/tugas/${t.tugas_id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) {
        const j = (await r.json().catch(() => null)) as { error?: string } | null;
        setGalat(j?.error ?? PESAN_GALAT.tugasGagal);
        return;
      }
      tutup();
      router.refresh();
    } catch {
      setGalat(PESAN_GALAT.jaringan);
    } finally {
      setBusy(false);
    }
  }

  async function setujuiMassal() {
    const daftarUsul = by("usulan");
    if (!daftarUsul.length) return;
    setBusy(true);
    setGalat(null);
    try {
      const r = await fetch("/api/tugas/massal", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ tugas_ids: daftarUsul.map((u) => u.tugas_id), pemilik: pemilikMassal }),
      });
      const j = (await r.json().catch(() => null)) as { data?: { disetujui: number }; error?: string } | null;
      if (!r.ok) {
        setGalat(j?.error ?? PESAN_GALAT.tugasGagal);
        return;
      }
      const p = PEOPLE[pemilikMassal];
      setWaMassal({
        url: buildWaBatchLink(
          p,
          daftarUsul.map((u) => ({ block_id: u.block_id, kab: u.kab, tenggat: u.tenggat })),
          baseUrl,
        ),
        n: j?.data?.disetujui ?? daftarUsul.length,
        nama: p.nama,
      });
      setDlgMassal(false);
      router.refresh();
    } catch {
      setGalat(PESAN_GALAT.jaringan);
    } finally {
      setBusy(false);
    }
  }

  const onAksi = (aksi: AksiKartu, t: TugasKartu) => {
    setGalat(null);
    if (aksi === "dirawat") void patch(t, { aksi: "status", ke: "dirawat" });
    else if (aksi === "buka") void patch(t, { aksi: "buka" });
    else setDlg({ aksi, t });
  };

  const kartu = (t: TugasKartu) => <TaskCard key={t.tugas_id} t={t} peran={peran} baseUrl={baseUrl} onAksi={onAksi} />;
  const ditolak = by("ditolak");
  const usulanList = by("usulan");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[13px] text-ink-3">
          Semua tugas operasional adalah simulasi: <DemoBadge />
        </p>
        {peran === "koordinator" && usulanList.length > 1 && (
          <Button varian="aksen" onClick={() => setDlgMassal(true)}>
            <CheckCheck size={16} aria-hidden />
            Setujui semua usulan ({usulanList.length})
          </Button>
        )}
      </div>

      {waMassal && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-siap/40 bg-siap-soft p-3 text-[14px] text-siap-ink">
          <span>
            <strong>{waMassal.n} usulan</strong> berhasil disetujui dan ditugaskan kepada <strong>{waMassal.nama}</strong>.
          </span>
          <a
            href={waMassal.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-2 rounded-control bg-siap px-3.5 text-[13px] font-medium text-white hover:brightness-95"
          >
            <MessageCircle size={16} aria-hidden />
            Kirim daftar kolektif via WhatsApp
          </a>
        </div>
      )}

      {galat && !dlg && !dlgMassal && (
        <p role="alert" className="rounded-control bg-telat-soft px-3 py-2 text-[14px] text-telat-ink">
          {galat}
        </p>
      )}

      <div role="tablist" aria-label="Status tugas" className="flex gap-1 overflow-x-auto md:hidden">
        {KOLOM.map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={aktif === s}
            onClick={() => setAktif(s)}
            className={cn("shrink-0 rounded-full border px-3 py-1.5 text-[13px] font-medium", aktif === s ? "border-ink bg-ink text-white" : "border-line bg-panel text-ink-2")}
          >
            {LABEL_STATUS_TUGAS[s]} <span className="tabular-nums">{by(s).length}</span>
          </button>
        ))}
      </div>

      <div className="md:overflow-x-auto md:pb-2">
        <div className="md:flex md:min-w-max md:gap-4">
          {KOLOM.map((s) => (
            <section key={s} aria-label={LABEL_STATUS_TUGAS[s]} className={cn("flex-col gap-3 md:flex md:w-72 md:shrink-0", aktif === s ? "flex" : "hidden")}>
              <h2 className="hidden items-center justify-between font-display text-[16px] font-semibold text-ink md:flex">
                {LABEL_STATUS_TUGAS[s]}
                <span className="rounded-full bg-panel-2 px-2 text-[13px] tabular-nums text-ink-2">{by(s).length}</span>
              </h2>
              {by(s).length === 0 ? (
                <p className="rounded-card border border-dashed border-line-2 px-4 py-8 text-center text-[14px] text-ink-3">{PESAN_KOSONG.tugas}</p>
              ) : (
                <div className="flex flex-col gap-3 md:max-h-[70vh] md:overflow-y-auto md:pr-1">{by(s).map(kartu)}</div>
              )}
            </section>
          ))}
        </div>
      </div>

      <details className="rounded-card border border-line bg-panel">
        <summary className="cursor-pointer px-4 py-3 font-display text-[16px] font-semibold text-ink">
          {LABEL_STATUS_TUGAS.ditolak} <span className="text-[13px] tabular-nums text-ink-2">({ditolak.length})</span>
        </summary>
        <div className="grid gap-3 p-4 pt-0 sm:grid-cols-2 lg:grid-cols-3">
          {ditolak.length === 0 ? <p className="text-[14px] text-ink-3">{PESAN_KOSONG.tugas}</p> : ditolak.map(kartu)}
        </div>
      </details>

      <Dialog open={dlgMassal} onClose={() => setDlgMassal(false)} judul={`Setujui massal ${usulanList.length} usulan tugas`}>
        <div className="flex flex-col gap-4">
          <p className="text-[14px] text-ink-2">
            Menyetujui seluruh kartu pada kolom <strong>Usulan</strong> yang sedang tampil sesuai filter kabupaten/urgensi, dengan mempertahankan tenggat aman akses tiap blok.
          </p>
          <label className="flex flex-col gap-1.5 text-[14px] font-medium text-ink">
            Tugaskan kepada regu / penanggung jawab
            <select
              value={pemilikMassal}
              onChange={(e) => setPemilikMassal(e.target.value as PersonaId)}
              className="h-10 rounded-control border border-line-2 bg-panel px-3 text-[14px] text-ink"
            >
              {PERSONA_LIST.filter((p) => p.id === "regu" || p.id === "pengelola").map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama} ({p.peran})
                </option>
              ))}
            </select>
          </label>
          {galat && <p role="alert" className="text-[14px] text-telat-ink">{galat}</p>}
          <div className="flex justify-end gap-2">
            <Button varian="ghost" onClick={() => setDlgMassal(false)}>
              Batal
            </Button>
            <Button varian="primer" disabled={busy} onClick={() => void setujuiMassal()}>
              {busy ? "Menyetujui…" : `Setujui ${usulanList.length} usulan`}
            </Button>
          </div>
        </div>
      </Dialog>

      <ApproveDialog tugas={dlg?.aksi === "setujui" ? dlg.t : null} busy={busy} galat={galat} onClose={tutup} onSubmit={(pemilik, tenggat) => dlg && patch(dlg.t, { aksi: "setujui", pemilik, tenggat })} />
      <RejectDialog tugas={dlg?.aksi === "tolak" ? dlg.t : null} busy={busy} galat={galat} onClose={tutup} onSubmit={(alasan, catatan, alasan_sumber) => dlg && patch(dlg.t, { aksi: "tolak", alasan, alasan_sumber, ...(catatan && { catatan }) })} />
      <ProofDialog tugas={dlg?.aksi === "terbukti" ? dlg.t : null} bukti={dlg ? bukti[dlg.t.block_id] : undefined} busy={busy} galat={galat} onClose={tutup} onSubmit={() => dlg && patch(dlg.t, { aksi: "status", ke: "terbukti" })} />
    </div>
  );
}
