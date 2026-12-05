"use client";

import { useState } from "react";
import { Download, FileText } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { ErrorCard } from "@/components/ui/ErrorCard";
import { Skeleton } from "@/components/ui/Skeleton";

type Hasil = { teks: string; sumber: "ai" | "template" };

/** Ringkasan pimpinan dirampingkan menjadi modal on-demand + ekspor CSV agar tidak mendorong daftar Urus Ini Dulu ke bawah. */
export function AiSummary({ elNino, kab = null }: { elNino: boolean; kab?: string | null }) {
  const [buka, setBuka] = useState(false);
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [muat, setMuat] = useState(false);
  const [galat, setGalat] = useState(false);
  const [tersalin, setTersalin] = useState(false);

  async function tulis() {
    setMuat(true);
    setGalat(false);
    setTersalin(false);
    try {
      const r = await fetch(`/api/ringkasan-ai?elnino=${elNino ? 1 : 0}`);
      const j = (await r.json().catch(() => null)) as { data?: Hasil } | null;
      if (!r.ok || !j?.data) throw new Error();
      setHasil(j.data);
    } catch {
      setGalat(true);
    } finally {
      setMuat(false);
    }
  }

  function bukaModal() {
    setBuka(true);
    if (!hasil && !muat) void tulis();
  }

  async function salin() {
    try {
      await navigator.clipboard.writeText(hasil?.teks ?? "");
      setTersalin(true);
    } catch {
      setTersalin(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button varian="sekunder" onClick={bukaModal}>
          <FileText size={16} strokeWidth={1.75} aria-hidden />
          Ringkasan pimpinan
        </Button>
        <a
          href={kab ? `/api/ekspor.csv?kab=${encodeURIComponent(kab)}` : "/api/ekspor.csv"}
          className="inline-flex min-h-10 items-center gap-2 rounded-control border border-line-2 bg-panel px-3.5 py-2 text-[14px] font-medium text-ink hover:bg-panel-2"
        >
          <Download size={16} strokeWidth={1.75} aria-hidden />
          {kab ? "Unduh CSV kabupaten ini" : "Unduh CSV prioritas"}
        </a>
      </div>

      <Dialog open={buka} onClose={() => setBuka(false)} judul="Ringkasan kesiapan untuk pimpinan">
        <div className="flex flex-col gap-4">
          {muat ? (
            <Skeleton className="h-24 w-full" />
          ) : galat ? (
            <ErrorCard onRetry={tulis} />
          ) : hasil ? (
            <>
              <p className="rounded-control border border-line bg-panel-2 p-3.5 text-[15px] leading-6 text-ink">{hasil.teks}</p>
              <p className="text-[12px] text-ink-3">
                Sumber kalimat: {hasil.sumber === "ai" ? "dirangkai AI dari angka basis data TABAT" : "templat berbasis angka basis data TABAT"} (simulasi operasional demo).
              </p>
              <div className="flex flex-wrap justify-end gap-2">
                <Button varian="ghost" onClick={tulis}>
                  Tulis ulang
                </Button>
                <Button varian="primer" onClick={salin}>
                  {tersalin ? "Tersalin" : "Salin teks"}
                </Button>
              </div>
            </>
          ) : null}
        </div>
      </Dialog>
    </>
  );
}
