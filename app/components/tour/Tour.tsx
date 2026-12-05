"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { HelpCircle } from "lucide-react";
import { LANGKAH } from "./steps";

const KUNCI = "tabat:tur:selesai";
const KUNCI_IDX = "tabat:tur:idx";
const LEBAR = 360;

function cari(kunci: string): HTMLElement | null {
  const semua = document.querySelectorAll<HTMLElement>(`[data-tour="${kunci}"]`);
  for (const el of semua) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}

const simpanIdx = (i: number | null) => {
  try {
    if (i === null) sessionStorage.removeItem(KUNCI_IDX);
    else sessionStorage.setItem(KUNCI_IDX, String(i));
  } catch {}
};
const bacaIdx = (): number | null => {
  try {
    const v = sessionStorage.getItem(KUNCI_IDX);
    return v === null ? null : Number(v);
  } catch {
    return null;
  }
};

function diRute(href: string): boolean {
  const u = new URL(href, location.origin);
  if (u.pathname !== location.pathname) return false;
  const want = u.searchParams.get("nasional") === "1";
  const have = new URLSearchParams(location.search).get("nasional") === "1";
  return want === have;
}

export function Tour() {
  const path = usePathname();
  const router = useRouter();
  const sp = useSearchParams();
  const tanpaTur = sp.get("tur") === "0";
  const [idx, setIdx] = useState<number | null>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const dlg = useRef<HTMLDivElement>(null);
  const tombolTur = useRef<HTMLButtonElement>(null);

  // Lanjutkan tur setelah pindah halaman, atau tampil otomatis di "/" pada kunjungan pertama.
  useEffect(() => {
    if (tanpaTur) return;
    let target = bacaIdx();
    if (target === null && path === "/") {
      try {
        if (!localStorage.getItem(KUNCI)) target = 0;
      } catch {}
    }
    if (target === null || target >= LANGKAH.length) return;
    const L = LANGKAH[target];
    if (!diRute(L.href)) return;
    let n = 0;
    const t = setInterval(() => {
      if (cari(L.kunci)) {
        clearInterval(t);
        setIdx(target);
      } else if (++n > 30) {
        clearInterval(t);
        setIdx(target);
      }
    }, 250);
    return () => clearInterval(t);
  }, [path, sp, tanpaTur]);

  const tutup = useCallback(() => {
    try {
      localStorage.setItem(KUNCI, "1");
    } catch {}
    simpanIdx(null);
    setIdx(null);
    tombolTur.current?.focus();
  }, []);

  const pergi = useCallback(
    (i: number) => {
      if (i < 0) return;
      if (i >= LANGKAH.length) return tutup();
      const L = LANGKAH[i];
      simpanIdx(i);
      if (diRute(L.href)) setIdx(i);
      else {
        setIdx(null);
        router.push(L.href);
      }
    },
    [router, tutup],
  );

  const ukur = useCallback(() => {
    if (idx === null) return;
    const el = cari(LANGKAH[idx].kunci);
    setRect(el ? el.getBoundingClientRect() : null);
  }, [idx]);

  useEffect(() => {
    if (idx === null) return;
    const el = cari(LANGKAH[idx].kunci);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    const raf = requestAnimationFrame(ukur);
    const t = setTimeout(ukur, 450);
    window.addEventListener("resize", ukur);
    window.addEventListener("scroll", ukur, true);
    dlg.current?.focus();
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      window.removeEventListener("resize", ukur);
      window.removeEventListener("scroll", ukur, true);
    };
  }, [idx, ukur]);

  useEffect(() => {
    if (idx === null) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") tutup();
      if (e.key === "ArrowRight") pergi(idx + 1);
      if (e.key === "ArrowLeft") pergi(idx - 1);
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [idx, tutup, pergi]);

  const vw = typeof window === "undefined" ? 1024 : window.innerWidth;
  const vh = typeof window === "undefined" ? 768 : window.innerHeight;
  let gaya: React.CSSProperties;
  if (vw < 640) gaya = { left: 8, right: 8, bottom: 72 };
  else if (rect) {
    const left = Math.min(Math.max(8, rect.left), vw - LEBAR - 8);
    const bawah = rect.bottom + 12 + 220 < vh;
    gaya = { left, width: LEBAR, top: bawah ? rect.bottom + 12 : Math.max(8, rect.top - 12 - 220) };
  } else gaya = { left: "50%", top: "50%", width: LEBAR, transform: "translate(-50%, -50%)" };

  const L = idx === null ? null : LANGKAH[idx];
  const teks = L ? L.isi(typeof document === "undefined" ? null : cari(L.kunci)) : "";

  return (
    <>
      {!tanpaTur && (
        <button
          ref={tombolTur}
          type="button"
          aria-label="Mulai tur cerita TABAT"
          onClick={() => pergi(0)}
          className="kaca fixed bottom-[92px] right-4 z-30 flex h-11 min-w-11 justify-center items-center gap-1.5 rounded-full px-3 text-[14px] font-medium text-ink-2 backdrop-blur-md hover:bg-panel md:bottom-6 md:left-6 md:right-auto"
        >
          <HelpCircle size={18} aria-hidden />
          <span className="hidden md:inline">Tur cerita</span>
        </button>
      )}
      {L && idx !== null && (
        <>
          <div className="fixed inset-0 z-40 bg-ink/30" aria-hidden onClick={tutup} />
          {rect && (
            <div
              aria-hidden
              className="pointer-events-none fixed z-40 rounded-control outline outline-2 outline-offset-2 outline-sorot"
              style={{ left: rect.left - 4, top: rect.top - 4, width: rect.width + 8, height: rect.height + 8 }}
            />
          )}
          <div
            ref={dlg}
            role="dialog"
            aria-modal="false"
            aria-labelledby="tur-judul"
            tabIndex={-1}
            style={gaya}
            className="fixed z-50 max-w-[calc(100vw-16px)] rounded-card border border-line bg-panel p-4 shadow-[0_8px_24px_rgba(0,0,0,0.18)] outline-none"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12px] text-ink-3" aria-live="polite">
                Langkah {idx + 1} dari {LANGKAH.length}
              </p>
              <div aria-hidden className="flex gap-1">
                {LANGKAH.map((_, i) => (
                  <span key={i} className={`h-1.5 w-4 rounded-full ${i <= idx ? "bg-aksen" : "bg-line-2"}`} />
                ))}
              </div>
            </div>
            <h2 id="tur-judul" className="mt-1 font-display text-[17px] font-semibold">
              {L.judul}
            </h2>
            <p className="mt-1 text-[14px] leading-[21px] text-ink-2">{teks}</p>
            <div className="mt-4 flex items-center justify-between gap-2">
              <button type="button" onClick={tutup} className="h-10 rounded-control px-3 text-[14px] text-ink-2 hover:bg-ink/5">
                Tutup
              </button>
              <div className="flex gap-2">
                {idx > 0 && (
                  <button type="button" onClick={() => pergi(idx - 1)} className="h-10 rounded-control border border-line-2 px-4 text-[14px] font-medium hover:bg-panel-2">
                    Kembali
                  </button>
                )}
                <button type="button" onClick={() => pergi(idx + 1)} className="h-10 rounded-control bg-ink px-4 text-[14px] font-medium text-white hover:bg-ink-2">
                  {idx === LANGKAH.length - 1 ? "Selesai" : "Lanjut"}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
