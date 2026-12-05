"use client";

import { useState } from "react";
import { Card, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import { fmtNum, fmtPct } from "@/lib/format";
import type { ReplayUpgradedRow, Skenario } from "@/lib/replay";

export function ReplayStats({
  skenario,
  upgraded,
  dekomposisi,
}: {
  skenario: Skenario[];
  upgraded: ReplayUpgradedRow[];
  dekomposisi: { berulang: number; sekali: number; baru: number };
}) {
  const [periode, setPeriode] = useState<"2015-2022 -> 2023" | "2015-2018 -> 2019">("2015-2022 -> 2023");
  const daftar = upgraded.filter((u) => u.periode === periode);
  const [pilihId, setPilihId] = useState<number>(daftar[0]?.id ?? 1);

  const aktif = daftar.find((u) => u.id === pilihId) ?? daftar[0];
  const ber = skenario.find((x) => x.skenario === "berulang_2015_22");
  const acak = skenario.find((x) => x.skenario === "acak");

  if (!aktif) return null;

  return (
    <Card className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>Uji mundur bebas kebocoran data</CardTitle>
        <Badge varian="netral">Data nyata: MODIS × BIG</Badge>
      </div>

      <div role="tablist" aria-label="Pilih musim kering uji" className="flex flex-wrap gap-1.5 text-[12px]">
        {(
          [
            ["2015-2022 -> 2023", "Uji 2023 (latih 2015–2022)"],
            ["2015-2018 -> 2019", "Uji 2019 (latih 2015–2018)"],
          ] as const
        ).map(([p, lbl]) => (
          <button
            key={p}
            type="button"
            role="tab"
            aria-selected={periode === p}
            onClick={() => {
              setPeriode(p);
              const first = upgraded.find((u) => u.periode === p);
              if (first) setPilihId(first.id);
            }}
            className={cn(
              "rounded-full px-3 py-1 font-medium transition-colors",
              periode === p ? "bg-ink text-white" : "border border-line-2 bg-panel-2 text-ink-2 hover:text-ink",
            )}
          >
            {lbl}
          </button>
        ))}
      </div>

      <label className="flex flex-col gap-1 text-[12px] font-medium text-ink-3">
        Skenario aturan prioritas
        <select
          value={aktif.id}
          onChange={(e) => setPilihId(Number(e.target.value))}
          className="h-9 rounded-control border border-line-2 bg-panel px-2.5 text-[13px] font-medium text-ink"
        >
          {daftar.map((u) => (
            <option key={u.id} value={u.id}>
              {u.skenario} ({fmtPct(u.pct_blok)} blok &rarr; {fmtPct(u.pct_tangkap)})
            </option>
          ))}
        </select>
      </label>

      <div className="rounded-control bg-panel-2 p-3">
        <p className="font-display text-[26px] font-bold leading-[32px] text-ink">
          {fmtPct(aktif.pct_blok)} blok &rarr; {fmtPct(aktif.pct_tangkap)} jejak {periode.endsWith("2023") ? "2023" : "2019"}
        </p>
        <p className="mt-1 text-[14px] leading-[20px] text-ink-2">
          Memeriksa <strong className="text-ink">{fmtNum(aktif.blok)} blok</strong> menyentuh {fmtPct(aktif.pct_tangkap)} bukti positif pada musim uji, sekitar{" "}
          <strong className="text-aksen">{fmtNum(aktif.lift, 1)}&times; pilihan acak</strong> (ekspektasi analitis {fmtPct(aktif.ekspektasi_acak)}; CI 95% Monte Carlo{" "}
          {fmtPct(aktif.mc_ci_low)}–{fmtPct(aktif.mc_ci_high)}).
        </p>
      </div>

      {ber && acak && periode.endsWith("2023") && (
        <p className="text-[12px] text-ink-3">
          Tolok ukur aturan sederhana (&ge;1 sel berulang): {fmtPct(ber.pct_blok)} blok ({fmtNum(ber.blok)} blok) &rarr; {fmtPct(ber.pct_tangkap_2023)} vs sampel acak {fmtPct(acak.pct_tangkap_2023)}.
        </p>
      )}

      <div className="border-t border-line pt-3">
        <p className="text-[12px] font-semibold text-ink-2">Dekomposisi jujur jejak 2023 (mengapa kelas Pantau tetap diperlukan):</p>
        <div className="mt-2 flex h-3 w-full overflow-hidden rounded-full bg-panel-2" aria-hidden>
          <span style={{ width: `${dekomposisi.berulang}%` }} className="bg-tipe-3" title={`Blok berulang: ${fmtPct(dekomposisi.berulang)}`} />
          <span style={{ width: `${dekomposisi.sekali}%` }} className="bg-sorot" title={`Bekas bakar 1x: ${fmtPct(dekomposisi.sekali)}`} />
          <span style={{ width: `${dekomposisi.baru}%` }} className="bg-tipe-1" title={`Belum berjejak: ${fmtPct(dekomposisi.baru)}`} />
        </div>
        <div className="mt-1.5 flex flex-wrap justify-between gap-2 text-[12px] text-ink-2">
          <span><strong className="text-tipe-3">{fmtPct(dekomposisi.berulang)}</strong> blok berulang</span>
          <span><strong className="text-ink">{fmtPct(dekomposisi.sekali)}</strong> bekas 1&times; (Pantau)</span>
          <span><strong className="text-ink-3">{fmtPct(dekomposisi.baru)}</strong> lokasi baru</span>
        </div>
      </div>
    </Card>
  );
}
