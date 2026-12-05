import type { Metadata } from "next";
import { getFacts } from "@/lib/data";
import { one } from "@/lib/db";
import { Landing } from "@/components/landing/Landing";

export const metadata: Metadata = {
  title: "TABAT · Ingat tempatnya, basahi gambutnya, sebelum Agustus",
  description: "Alat kerja pencegahan karhutla gambut: telusuri blok berulang, ukur muka air, bagi tugas, basahi, dan tuntaskan bukti sebelum musim kering.",
};

/** Landing page: angka riset dibaca dari DB (bukan hard-code). */
export default function Beranda() {
  const f = new Map(getFacts().map((r) => [r.key, Number(r.value)]));
  const p1 = one<{ n: number }>("select count(*) n from blocks where kelas = 'P1'")?.n ?? 0;
  const kab = one<{ n: number }>("select count(*) n from kabupaten where fokus = 1")?.n ?? 0;
  return (
    <Landing
      angka={{
        aguOkt: f.get("agu_okt_pct") ?? 0,
        p1,
        hotspotBlok: f.get("hotspot_pct_blok") ?? 0,
        hotspotLuas: f.get("hotspot_pct_luas") ?? 0,
        kab,
      }}
    />
  );
}
