import Link from "next/link";
import { cn } from "@/lib/cn";
import { heroHref } from "./href";

/** Sakelar "Mode kemarau ekstrem (El Niño / IOD+)?" lewat query ?elnino=1. */
export function ElNinoToggle({ aktif, kab, peta3d }: { aktif: boolean; kab?: string | null; peta3d?: boolean }) {
  return (
    <Link
      href={heroHref({ elnino: !aktif, kab, peta3d })}
      role="switch"
      aria-checked={aktif}
      scroll={false}
      className="inline-flex min-h-10 flex-wrap items-center gap-2.5 rounded-control border border-line-2 bg-panel px-3 py-2 text-[13px] font-medium text-ink hover:bg-panel-2 sm:text-[14px]"
    >
      <span aria-hidden className={cn("relative h-6 w-10 shrink-0 rounded-full transition-colors", aktif ? "bg-aksen" : "bg-line-2")}>
        <span className={cn("absolute top-1 h-4 w-4 rounded-full bg-white transition-all", aktif ? "left-5" : "left-1")} />
      </span>
      <span>Kemarau ekstrem (El Niño / IOD+)?</span>
      <span className="text-ink-3">{aktif ? "Ya · P1+P2 (524 blok)" : "Tidak · P1 (358 blok)"}</span>
    </Link>
  );
}
