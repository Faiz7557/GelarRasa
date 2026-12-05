"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Smartphone, X } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";

export function FieldSimulatorDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [peranSim, setPeranSim] = useState<"regu" | "pengelola">("regu");
  const [frameKey, setFrameKey] = useState(0);

  useEffect(() => {
    if (!open) return;
    const onMsg = (e: MessageEvent) => {
      if (e.data === "tabat:sync") router.refresh();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("message", onMsg);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("message", onMsg);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose, router]);

  async function pilihPeranLapangan(p: "regu" | "pengelola") {
    setPeranSim(p);
    await fetch("/api/auth/ganti", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ persona: p }),
    }).catch(() => {});
    setFrameKey((k) => k + 1);
    router.refresh();
  }

  if (!open) return null;

  return (
    <aside
      aria-label="Simulator ponsel TABAT Lapangan"
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-[420px] flex-col border-l border-line-2 bg-ground shadow-[-12px_0_32px_rgba(44,35,24,0.18)]"
    >
      <div className="flex items-center justify-between gap-2 border-b border-ground/15 bg-ink px-4 py-3 text-ground">
        <div className="flex items-center gap-2">
          <Smartphone size={18} className="text-sorot" aria-hidden />
          <div>
            <p className="font-display text-[15px] font-semibold leading-5">Simulator HP Lapangan</p>
            <p className="text-[12px] text-on-dark-2">Sinkron langsung dengan papan & peta</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Link
            href="/lapangan"
            onClick={onClose}
            title="Buka layar penuh"
            className="flex h-8 w-8 items-center justify-center rounded-control text-ground/80 hover:bg-ground/10 hover:text-ground"
          >
            <ExternalLink size={16} aria-hidden />
          </Link>
          <button
            type="button"
            aria-label="Tutup simulator lapangan"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-control text-ground/80 hover:bg-ground/10 hover:text-ground"
          >
            <X size={18} aria-hidden />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-b border-line bg-panel px-3 py-2 text-[12px]">
        <span className="font-medium text-ink-2">Peran di ponsel:</span>
        <div className="flex gap-1">
          {(
            [
              ["regu", "Regu MPA (Periksa)"],
              ["pengelola", "Pengelola (Rawat)"],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => void pilihPeranLapangan(id)}
              className={cn(
                "rounded-full px-2.5 py-1 font-medium transition-colors",
                peranSim === id ? "bg-ink text-white" : "border border-line-2 bg-panel-2 text-ink-2 hover:text-ink",
              )}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center overflow-hidden p-3">
        <div className="flex h-full w-full max-w-[375px] flex-col overflow-hidden rounded-[24px] border-[4px] border-ink bg-ground shadow-md">
          <div className="flex h-5 items-center justify-center bg-ink">
            <span aria-hidden className="h-1.5 w-16 rounded-full bg-ground/25" />
          </div>
          <iframe
            key={frameKey}
            src="/lapangan?tur=0&embed=1"
            title="TABAT Lapangan Mobile Preview"
            className="h-full w-full flex-1 border-0 bg-ground"
          />
        </div>
      </div>
    </aside>
  );
}
