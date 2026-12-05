"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { PESAN_GALAT } from "@/lib/copy";
import { PERSONA_LIST, type PersonaId } from "@/lib/people";

const DESKRIPSI_PERAN: Record<PersonaId, { tugas: string; rute: string }> = {
  koordinator: {
    tugas: "Pemilik tunggal di tingkat KPH/DLH: memantau kesiapan pra-1 Agustus, menyetujui/menolak usulan, dan mengunci tenggat.",
    rute: "/",
  },
  regu: {
    tugas: "MPA & Manggala Agni: memeriksa lokasi prioritas di lapangan, mengukur muka air (ambang 40 cm), dan memotret kondisi sekat secara luring.",
    rute: "/lapangan",
  },
  pengelola: {
    tugas: "Pemerintah Desa & Pengelola Lahan: memperbaiki sekat kanal rusak/rembes serta melakukan pembasahan sebelum puncak kemarau.",
    rute: "/tugas",
  },
  kampus: {
    tugas: "Mitra Teknis & Kampus: memverifikasi bukti foto sebelum–sesudah, mengevaluasi alasan tolak, dan memutakhirkan analisis MODIS–BIG.",
    rute: "/bukti",
  },
};

export function MasukForm() {
  const router = useRouter();
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState<PersonaId | null>(null);

  async function pilih(id: PersonaId) {
    setSibuk(id);
    setGalat(null);
    try {
      await fetch("/api/auth/masuk", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ demo: true }) });
      const r = await fetch("/api/auth/ganti", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ persona: id }),
      });
      if (!r.ok) throw new Error();
      router.push(DESKRIPSI_PERAN[id].rute);
      router.refresh();
    } catch {
      setGalat(PESAN_GALAT.jaringan);
      setSibuk(null);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {PERSONA_LIST.map((p) => (
          <button
            key={p.id}
            type="button"
            disabled={sibuk !== null}
            onClick={() => void pilih(p.id)}
            className="group flex flex-col justify-between gap-3 rounded-card border border-line-2 bg-panel-2/60 p-4 text-left transition-colors hover:border-aksen hover:bg-panel focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-60"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sorot font-display text-[14px] font-bold text-ink">
                {p.inisial}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-[16px] font-semibold text-ink">{p.peran}</p>
                <p className="text-[12px] text-ink-3">{p.nama} · {p.jabatan}</p>
              </div>
            </div>
            <p className="text-[13px] leading-[19px] text-ink-2">{DESKRIPSI_PERAN[p.id].tugas}</p>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-aksen group-hover:underline">
              {sibuk === p.id ? "Membuka peran…" : `Masuk sebagai ${p.peran}`}
              <ArrowRight size={14} aria-hidden />
            </span>
          </button>
        ))}
      </div>
      {galat && (
        <p role="alert" className="rounded-control bg-telat-soft px-3 py-2 text-[14px] text-telat-ink">
          {galat}
        </p>
      )}
    </div>
  );
}
