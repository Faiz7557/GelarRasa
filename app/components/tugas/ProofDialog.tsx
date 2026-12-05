"use client";

import { AKSI } from "@/lib/copy";
import { fmtTanggal } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import type { Bukti, TugasKartu } from "./types";
import { DemoBadge } from "@/components/ui/DemoBadge";

export function ProofDialog({
  tugas,
  bukti,
  busy,
  galat,
  onClose,
  onSubmit,
}: {
  tugas: TugasKartu | null;
  bukti: Bukti | undefined;
  busy: boolean;
  galat: string | null;
  onClose: () => void;
  onSubmit: () => void;
}) {
  return (
    <Dialog open={!!tugas} onClose={onClose} judul={`Verifikasi bukti penyelesaian · Blok ${tugas?.block_id ?? ""}`}>
      {tugas && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 text-[13px] text-ink-2">
            <span>Dokumentasi lapangan &amp; pengukuran TMAT</span>
            <DemoBadge />
          </div>
          {bukti ? (
            <>
              {bukti.sebelum ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5 rounded-control border border-line bg-panel-2 p-2.5">
                    <p className="text-[12px] font-semibold text-telat-ink">Sebelum dirawat ({fmtTanggal(bukti.sebelum.tanggal)})</p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={bukti.sebelum.foto} alt={`Foto awal blok ${tugas.block_id}`} className="w-full rounded-control border border-line bg-panel object-contain" />
                    <p className="text-[12px] text-ink-2">
                      TMAT {bukti.sebelum.muka_air_cm ?? "-"} cm · sekat {bukti.sebelum.kondisi_tabat ?? "-"}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1.5 rounded-control border border-siap/40 bg-siap-soft/50 p-2.5">
                    <p className="text-[12px] font-semibold text-siap-ink">Sesudah dirawat ({fmtTanggal(bukti.tanggal)})</p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={bukti.foto} alt={`Foto akhir blok ${tugas.block_id}`} className="w-full rounded-control border border-line bg-panel object-contain" />
                    <p className="text-[12px] text-ink">
                      TMAT <strong>{bukti.muka_air_cm ?? "-"} cm</strong> · sekat <strong>{bukti.kondisi_tabat ?? "-"}</strong>
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={bukti.foto} alt={`Foto kunjungan terakhir blok ${tugas.block_id}`} className="max-h-72 w-full rounded-control border border-line bg-panel-2 object-contain" />
                  <dl className="grid grid-cols-3 gap-2 rounded-control bg-panel-2 p-2.5 text-[13px]">
                    <div>
                      <dt className="text-ink-3">Tanggal</dt>
                      <dd className="font-medium text-ink">{fmtTanggal(bukti.tanggal)}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-3">Muka air</dt>
                      <dd className="font-medium tabular-nums text-ink">{bukti.muka_air_cm == null ? "-" : `${bukti.muka_air_cm} cm`}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-3">Kondisi sekat</dt>
                      <dd className="font-medium text-ink">{bukti.kondisi_tabat ?? "-"}</dd>
                    </div>
                  </dl>
                </>
              )}
              <p className="rounded-control border border-line bg-ground/70 px-3 py-2 text-[12px] text-ink-2">
                Setelah disahkan, sistem menjadwalkan <strong>pemeriksaan ulang H-14 sebelum 1 Agustus</strong> untuk memastikan muka air tetap &le; 40 cm.
              </p>
            </>
          ) : (
            <p className="text-ink-2">Belum ada kunjungan berfoto untuk blok ini.</p>
          )}
          {galat && (
            <p role="alert" className="text-[14px] text-telat-ink">
              {galat}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button varian="ghost" onClick={onClose}>
              {AKSI.batal}
            </Button>
            <Button varian="primer" disabled={busy || !bukti} onClick={onSubmit}>
              {AKSI.tandaiTerbukti}
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
