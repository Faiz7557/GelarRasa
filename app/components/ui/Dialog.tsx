"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { AKSI } from "@/lib/copy";

type Props = { open: boolean; onClose: () => void; judul: string; children: React.ReactNode; className?: string };

/** <dialog> native: showModal() memberi focus trap, Escape, dan aria-modal. */
export function Dialog({ open, onClose, judul, children, className }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={cn("m-auto w-[min(92vw,480px)] rounded-card border border-white/60 bg-panel p-0 text-ink shadow-[inset_0_1px_1px_rgb(255_255_255/0.85),0_24px_48px_-16px_rgb(44_35_24/0.4)] backdrop:bg-ink/30 backdrop:backdrop-blur-sm", className)}
    >
      {open && (
        <div className="p-5">
          <div className="mb-3 flex items-start justify-between gap-4">
            <h2 id={titleId} className="font-display text-[18px] font-semibold leading-6">
              {judul}
            </h2>
            <button type="button" onClick={onClose} aria-label={AKSI.tutup} className="rounded-control p-1 text-ink-2 hover:bg-ink/5">
              <X size={20} strokeWidth={1.75} aria-hidden />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
