"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CalendarClock, Columns2, Droplets, History, ListTodo, Map, ShieldCheck, Smartphone, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { GRUP_MENU, MENU_LAPANGAN, SHELL } from "@/lib/copy";
import LiquidGlassExpandableSidebar, { type GlassNavGroup } from "@/components/ui/liquid-glass-expandable-sidebar";

const IKON: Record<string, LucideIcon> = { CalendarClock, Columns2, Map, ListTodo, History, ShieldCheck };
/** Label pendek bar bawah HP: 6 item di 375 px tidak muat label penuh (terpotong). */
const PENDEK: Record<string, string> = { kesiapan: "Kesiapan", peta: "Peta", banding: "Banding", tugas: "Tugas", bukti: "Bukti", lapangan: "Lapangan" };

/** Token TABAT untuk kaca sidebar; inset = navbar 69 (12 jarak + 57) + jarak atas 12 + bawah 16. */
const KACA = {
  "--gn-card": "var(--panel)",
  "--gn-ink": "var(--ink)",
  "--gn-line": "var(--line-2)",
  "--gn-ring": "var(--ink)",
  "--gn-sidebar-inset": "97px",
} as CSSProperties;

const aktif = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));

/** Sidebar 248 px (desktop) dan bar bawah (≤ 768 px). `terlambat` = jumlah tugas terlambat (badge pada Tugas). */
export function Sidebar({ terlambat }: { terlambat?: number }) {
  const path = usePathname();
  const router = useRouter();
  const flat = GRUP_MENU.flatMap((g) => g.item);
  // Status selalu berteks: jumlah terlambat ikut di label Tugas.
  const grup: GlassNavGroup[] = [
    ...GRUP_MENU.map((g) => ({
      label: g.pertanyaan,
      items: g.item.map((it) => {
        const Ikon = IKON[it.ikon];
        return {
          id: it.kunci,
          href: it.href,
          label: it.kunci === "tugas" && terlambat ? `${it.label} · ${SHELL.badgeTerlambat(terlambat)}` : it.label,
          icon: <Ikon />,
          tour: it.kunci === "tugas" || it.kunci === "bukti" ? it.kunci : undefined,
        };
      }),
    })),
    { label: "", items: [{ id: "lapangan", href: MENU_LAPANGAN.href, label: MENU_LAPANGAN.label, detail: MENU_LAPANGAN.catatan, icon: <Smartphone /> }] },
  ];

  return (
    <>
      <aside className="hidden shrink-0 md:block">
        <div className="sticky top-[69px] pl-4 pt-3">
          <LiquidGlassExpandableSidebar
            groups={grup}
            activeId={grup.flatMap((g) => g.items).find((it) => aktif(path, it.href))?.id}
            brand={SHELL.menuUtama}
            brandDetail="Telusuri sampai tuntas"
            brandIcon={<Droplets />}
            accent="var(--aksen)"
            glass={{ distortion: 20 }}
            onNavigate={(it, e) => {
              e.preventDefault();
              router.push(it.href);
            }}
            style={KACA}
          />
        </div>
      </aside>

      <nav aria-label={SHELL.menuUtama} className="fixed inset-x-2 bottom-2 z-30 flex rounded-[22px] border border-white/60 bg-panel/75 shadow-[inset_0_1px_1px_rgb(255_255_255/0.85),0_12px_24px_-12px_rgb(44_35_24/0.4)] backdrop-blur-xl backdrop-saturate-150 md:hidden">
        {[...flat, { kunci: "lapangan", label: "Lapangan", href: MENU_LAPANGAN.href, ikon: "Smartphone" }].map((it) => {
          const Ikon = it.ikon === "Smartphone" ? Smartphone : IKON[it.ikon];
          const on = aktif(path, it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={on ? "page" : undefined}
              data-tour={it.kunci === "tugas" || it.kunci === "bukti" ? it.kunci : undefined}
              className={cn("flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 text-[10.5px] font-medium leading-[14px] tracking-[-0.01em]", on ? "text-ink" : "text-ink-3")}
            >
              <span className={cn("rounded-full px-3 py-0.5", on && "bg-sorot text-ink")}>
                <Ikon size={20} strokeWidth={1.75} aria-hidden />
              </span>
              <span className="max-w-full truncate">{PENDEK[it.kunci] ?? it.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
