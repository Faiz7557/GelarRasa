"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, RotateCcw, Smartphone, Users } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { AKSI, SHELL } from "@/lib/copy";
import { PERSONA_LIST, type Persona, type PersonaId } from "@/lib/people";
import { Wordmark } from "./Wordmark";
import { FieldSimulatorDrawer } from "./FieldSimulatorDrawer";
import { CountdownBadge } from "@/components/ui/CountdownBadge";
import { Button } from "@/components/ui/Button";

function Avatar({ p, className }: { p: Persona; className?: string }) {
  return (
    <span aria-hidden className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sorot text-[12px] font-medium text-ink", className)}>
      {p.inisial}
    </span>
  );
}

export function Header({ persona }: { persona: Persona }) {
  const router = useRouter();
  const menu = useRef<HTMLDetailsElement>(null);
  const [pesan, setPesan] = useState<{ ok: boolean; teks: string } | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [simHp, setSimHp] = useState(false);

  async function post(url: string, body?: unknown) {
    return fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  }

  async function ganti(id: PersonaId) {
    if (menu.current) menu.current.open = false;
    if (id === persona.id) return;
    try {
      const r = await post("/api/auth/ganti", { persona: id });
      if (!r.ok) throw new Error();
      router.refresh();
    } catch {
      setPesan({ ok: false, teks: SHELL.gantiGagal });
    }
  }

  async function reset() {
    setSibuk(true);
    setPesan(null);
    try {
      const r = await post("/api/demo/reset");
      if (!r.ok) throw new Error();
      setPesan({ ok: true, teks: SHELL.resetBerhasil });
      router.refresh();
    } catch {
      setPesan({ ok: false, teks: SHELL.resetGagal });
    } finally {
      setSibuk(false);
    }
  }

  return (
    <header className="relative rounded-[26px] text-ink">
      {/* Kaca di lapisan terpisah: backdrop-filter pada <header> akan mengurung drawer `fixed` di bawah. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] bg-panel/65 shadow-[inset_0_0_0_0.75px_rgb(255_255_255/0.55),inset_0_1px_1px_rgb(255_255_255/0.85),0_12px_24px_-15px_rgb(44_35_24/0.5)] backdrop-blur-xl backdrop-saturate-150" />
      <div className="relative flex min-h-[57px] items-center gap-3 px-4 py-2 md:px-5">
        <Wordmark />
        <div className="hidden sm:block">
          <CountdownBadge />
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            aria-pressed={simHp}
            onClick={() => setSimHp((v) => !v)}
            className={cn(
              "hidden items-center gap-1.5 rounded-control border px-3 py-1.5 text-[13px] font-medium transition-colors lg:inline-flex",
              simHp ? "border-sorot bg-sorot text-ink" : "border-line-2 bg-panel/50 text-ink hover:bg-panel",
            )}
          >
            <Smartphone size={15} strokeWidth={1.75} aria-hidden />
            Simulator HP
          </button>
          <details ref={menu} className="relative text-ink">
            <summary
              aria-label={`${persona.nama} ${persona.peran}, ${SHELL.pilihPersona}`}
              className="flex cursor-pointer list-none items-center gap-2 rounded-control border border-line-2 bg-panel/50 px-2 py-1 hover:bg-panel marker:hidden [&::-webkit-details-marker]:hidden"
            >
              <Avatar p={persona} />
              <span className="hidden text-left leading-[18px] md:block">
                <span className="block text-[14px] font-medium">{persona.nama}</span>
                <span className="block text-[13px] text-ink-3">{persona.peran}</span>
              </span>
              <ChevronDown size={16} strokeWidth={1.75} aria-hidden className="text-ink-3" />
            </summary>
            <ul className="absolute right-0 z-10 mt-2 [&_:focus-visible]:outline-ink w-[min(86vw,288px)] rounded-card border border-line bg-panel p-1 shadow-[0_8px_24px_rgb(0_0_0/0.08)]">
              {PERSONA_LIST.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => ganti(p.id)}
                    aria-current={p.id === persona.id ? "true" : undefined}
                    className="flex w-full items-center gap-3 rounded-control px-2 py-2 text-left hover:bg-ink/5"
                  >
                    <Avatar p={p} />
                    <span className="flex-1 leading-[18px]">
                      <span className="block text-[14px] font-medium">{p.nama}</span>
                      <span className="block text-[13px] text-ink-3">{p.peran}</span>
                    </span>
                    {p.id === persona.id && <Check size={16} strokeWidth={1.75} aria-label="Persona aktif" />}
                  </button>
                </li>
              ))}
              <li className="mt-1 border-t border-line pt-1">
                <Link
                  href="/masuk?pilih=1"
                  onClick={() => {
                    if (menu.current) menu.current.open = false;
                  }}
                  className="flex w-full items-center gap-2 rounded-control px-2.5 py-2 text-[13px] font-medium text-ink-2 hover:bg-ink/5 hover:text-ink"
                >
                  <Users size={15} aria-hidden />
                  Lihat sinergi 4 stakeholder
                </Link>
              </li>
            </ul>
          </details>
          {persona.id === "koordinator" && (
            <Button varian="sekunder" onClick={reset} disabled={sibuk} aria-label={AKSI.resetDemo}>
              <RotateCcw size={16} strokeWidth={1.75} aria-hidden />
              <span className="hidden sm:inline">{sibuk ? SHELL.resetMemuat : AKSI.resetDemo}</span>
            </Button>
          )}
        </div>
      </div>
      {pesan && (
        <p role="status" className={cn("relative mx-2 mb-2 rounded-control px-3 py-1.5 text-[13px]", pesan.ok ? "bg-siap-soft text-siap-ink" : "bg-telat-soft text-telat-ink")}>
          {pesan.teks}
        </p>
      )}
      <FieldSimulatorDrawer open={simHp} onClose={() => setSimHp(false)} />
    </header>
  );
}
