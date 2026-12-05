import Link from "next/link";
import { cn } from "@/lib/cn";
import { LANGKAH_TABAT } from "@/lib/copy";

const RUTE_LANGKAH = ["/peta", "/blok/50980", "/tugas?status=usulan", "/tugas?status=dirawat", "/bukti"] as const;
const SUB_LANGKAH = ["Peta Triage", "Ukur Air & Tabat", "Kewenangan & Tenggat", "Rawat & Basahi", "Bukti & Cek Ulang"] as const;

/** `aktif` = indeks 0–4 (Telusuri … Tuntaskan), kini interaktif sebagai navigasi alur T·A·B·A·T. */
export function StepperTABAT({ aktif, blockId, className }: { aktif: 0 | 1 | 2 | 3 | 4; blockId?: number; className?: string }) {
  return (
    <nav aria-label="Langkah alur kerja TABAT" className={cn("-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0", className)}>
      {/* Satu baris di HP (geser horizontal), bukan dua baris yang memakan tinggi layar. */}
      <ol className="flex w-max items-center gap-x-2 text-[13px] font-medium sm:w-auto sm:flex-wrap sm:gap-y-1.5">
        {LANGKAH_TABAT.map((l, i) => {
          const href = i === 1 && blockId ? `/blok/${blockId}` : RUTE_LANGKAH[i];
          return (
            <li key={l} aria-current={i === aktif ? "step" : undefined} className="flex shrink-0 items-center gap-2">
              <Link
                href={href}
                title={`${i + 1}. ${l} — ${SUB_LANGKAH[i]}`}
                className={cn(
                  "tekan flex min-h-7 items-center gap-1.5 rounded-full px-3 py-1 focus-visible:outline-2 focus-visible:outline-ink",
                  i === aktif
                    ? "bg-ink text-white shadow-xs"
                    : i < aktif
                      ? "bg-siap-soft text-siap-ink hover:brightness-95"
                      : "border border-line bg-panel text-ink-2 hover:bg-panel-2 hover:text-ink",
                )}
              >
                <span className="tabular-nums font-semibold">{i + 1}</span>
                <span>{l}</span>
              </Link>
              {i < LANGKAH_TABAT.length - 1 && <span aria-hidden className="h-px w-3 bg-line-2" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
