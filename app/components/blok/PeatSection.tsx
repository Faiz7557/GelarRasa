"use client";

import { useState } from "react";
import { Card, CardTitle } from "@/components/ui/Card";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { cn } from "@/lib/cn";
import { AMBANG_AIR_CM } from "@/lib/rules";
import { fmtTanggal } from "@/lib/format";
import { peatGeometry } from "./peat";

const X0 = 135, W = 130, X1 = X0 + W, DX = 56, DY = -28;
const CX0 = 173, CX1 = 217, CANAL = 50, Y_MIN = 28;
const GELAP = "#3B2A1A", TABAT = "#D4943A", AIR = "#2F5E7A", TINTA = "#2C2318";

const KONDISI: Record<string, string> = {
  baik: "baik",
  rembes: "rembes",
  rusak: "rusak",
  jebol: "jebol",
  tidak_ada: "tidak ada",
};

const LABEL_BAHAN: Record<string, string> = {
  kayu: "Tabat papan kayu",
  karung_tanah: "Tabat karung tanah",
  beton: "Tabat beton",
};

function Tabat({ kondisi, bahan, yp }: { kondisi: string; bahan?: string | null; yp: number }) {
  const t = yp + 6, b = yp + CANAL, h = (b - t) / 3, w = CX1 - CX0;
  const warna = bahan === "beton" ? "#8E9390" : bahan === "karung_tanah" ? "#B88A4B" : TABAT;
  const plank = (i: number, x = CX0, ww = w) => (
    <rect key={`${i}-${x}`} x={x} y={t + i * h} width={ww} height={h} fill={warna} stroke={TINTA} strokeWidth={1.5} />
  );
  if (kondisi === "tidak_ada")
    return <rect x={CX0 + 1} y={t} width={w - 2} height={b - t} fill="none" stroke="#F0E6D3" strokeWidth={1.5} strokeDasharray="4 3" />;
  if (kondisi === "jebol")
    return (
      <g>
        {[0, 1, 2].map((i) => plank(i, CX0, 12))}
        {[0, 1, 2].map((i) => plank(i, CX1 - 12, 12))}
      </g>
    );
  return (
    <g>
      {[0, 1, 2].map((i) => plank(i))}
      {kondisi === "rusak" && (
        <polyline points={`${CX0 + 6},${t} ${CX0 + 18},${t + h * 1.4} ${CX0 + 12},${t + h * 2} ${CX0 + 26},${b}`} fill="none" stroke={TINTA} strokeWidth={2} />
      )}
      {kondisi === "rembes" &&
        [CX0 + 12, CX0 + 30].map((x) => (
          <path key={x} d={`M${x} ${b + 1} q-3 6 0 8 q3 -2 0 -8z`} fill="#9CC3DA" stroke={TINTA} strokeWidth={1} />
        ))}
    </g>
  );
}

type ModeSim = "tercatat" | "dirawat" | "tanpa_sekat";

export function PeatSection({
  mukaAirCm,
  kondisiTabat,
  bahanTabat,
  tabatId,
  tanggal,
}: {
  mukaAirCm: number | null;
  kondisiTabat: string | null;
  bahanTabat?: string | null;
  tabatId: string | null;
  tanggal?: string | null;
}) {
  const [mode, setMode] = useState<ModeSim>("tercatat");

  const airAktif =
    mode === "tercatat"
      ? mukaAirCm
      : mode === "dirawat"
        ? Math.min(28, mukaAirCm != null ? Math.max(18, Math.round(mukaAirCm * 0.45)) : 26)
        : 92;
  const kondisiAktif = mode === "tercatat" ? kondisiTabat : mode === "dirawat" ? "baik" : "jebol";

  const g = peatGeometry(airAktif, AMBANG_AIR_CM);
  const { yPermukaan: yp, yAmbang: ya, yAir, yDasar: yb } = g;
  const ym = yb + Y_MIN;
  const airAtas = g.status === "aman";
  const warnaAir = g.status === "kering" ? "fill-air-kering" : g.status === "aman" ? "fill-air-aman" : "fill-ink-2";
  const labelBahan = kondisiAktif === "tidak_ada" ? "Kanal tanpa sekat" : LABEL_BAHAN[bahanTabat ?? ""] ?? "Sekat kanal (tabat)";
  const warnaBahan = bahanTabat === "beton" ? "#8E9390" : bahanTabat === "karung_tanah" ? "#B88A4B" : TABAT;

  const tabatTeks = kondisiAktif
    ? `${tabatId ? `Tabat ${tabatId}` : "Tabat"}: ${KONDISI[kondisiAktif] ?? kondisiAktif.replaceAll("_", " ")}`
    : "Kondisi tabat belum dicatat";
  const aria =
    "Penampang gambut interaktif, ilustrasi. " +
    (g.status === "belum"
      ? "Muka air belum diukur. "
      : `Muka air ${g.label} di bawah permukaan, ${g.status === "kering" ? "di bawah" : "dalam"} ambang ${AMBANG_AIR_CM} cm. `) +
    `${tabatTeks}.`;
  const ln = (y: number) => `M${X0 - 8} ${y}H${X1}l${DX} ${DY}`;
  const fs = { fontSize: 14, fontWeight: 600 } as const;

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CardTitle>Penampang hidrologi gambut</CardTitle>
          <DemoBadge />
        </div>
        <div role="group" aria-label="Simulasi efek perawatan tabat" className="flex flex-wrap gap-1 text-[12px]">
          {(
            [
              ["tercatat", "Data tercatat"],
              ["dirawat", "Simulasi dirawat"],
              ["tanpa_sekat", "Jika jebol"],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              aria-pressed={mode === id}
              onClick={() => setMode(id)}
              className={cn(
                "rounded-full px-2.5 py-1 font-medium transition-colors",
                mode === id ? "bg-ink text-white" : "border border-line-2 bg-panel-2 text-ink-2 hover:text-ink",
              )}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {mode !== "tercatat" && (
        <p className="mt-2 rounded-control border border-sorot/50 bg-sorot/15 px-3 py-1.5 text-[12px] font-medium text-ink">
          {mode === "dirawat"
            ? "Simulasi edukasi: ketika sekat ditutup rapat sebelum kemarau, air tertahan di atas ambang 40 cm sehingga lapisan gambut bawah permukaan tetap basah."
            : "Simulasi edukasi: ketika sekat jebol/tak dirawat, kanal menguras air hingga >80 cm sehingga simpanan karbon gambut bawah tanah rentan membara (47,15% emisi nasional)."}
        </p>
      )}

      <svg viewBox="0 0 340 262" role="img" aria-label={aria} className="mx-auto mt-2 block h-auto w-full max-w-[460px]">
        <defs>
          <linearGradient id="peat-f" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8A6A48" />
            <stop offset="1" stopColor="#6B4A2E" />
          </linearGradient>
          <linearGradient id="peat-r" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6B4A2E" />
            <stop offset="1" stopColor="#4F3622" />
          </linearGradient>
        </defs>
        <polygon points={`${X0 + 8},${ym + 6} ${X1 + 8},${ym + 6} ${X1 + DX + 12},${ym + DY + 4} ${X0 + DX + 12},${ym + DY + 4}`} fill={TINTA} opacity={0.12} />
        <rect x={X0} y={yp} width={W} height={yb - yp} fill="url(#peat-f)" />
        <rect x={X0} y={yb} width={W} height={Y_MIN} fill="#C9B48F" />
        <polygon points={`${X1},${yp} ${X1 + DX},${yp + DY} ${X1 + DX},${yb + DY} ${X1},${yb}`} fill="url(#peat-r)" />
        <polygon points={`${X1},${yb} ${X1 + DX},${yb + DY} ${X1 + DX},${ym + DY} ${X1},${ym}`} fill="#A8946F" />
        <polygon points={`${X0},${yp} ${X1},${yp} ${X1 + DX},${yp + DY} ${X0 + DX},${yp + DY}`} fill="#9A7A56" />
        <polygon points={`${CX0},${yp} ${CX1},${yp} ${CX1 + DX},${yp + DY} ${CX0 + DX},${yp + DY}`} fill={GELAP} />
        <rect x={CX0} y={yp} width={CX1 - CX0} height={CANAL} fill={GELAP} />
        {yAir != null && (
          <g className="transition-all duration-300">
            <rect x={X0} y={yAir} width={W} height={yb - yAir} fill={AIR} opacity={0.45} />
            <polygon points={`${X1},${yAir} ${X1 + DX},${yAir + DY} ${X1 + DX},${yb + DY} ${X1},${yb}`} fill={AIR} opacity={0.45} />
            <path d={ln(yAir)} fill="none" stroke="#F0E6D3" strokeWidth={4.5} opacity={0.9} />
            <path d={ln(yAir)} fill="none" stroke={AIR} strokeWidth={2.5} />
          </g>
        )}
        <path d={ln(ya)} fill="none" stroke="#F0E6D3" strokeWidth={4.5} opacity={0.9} />
        <path d={ln(ya)} fill="none" stroke={TINTA} strokeWidth={2} strokeDasharray="6 4" />
        {kondisiAktif && <Tabat kondisi={kondisiAktif} bahan={bahanTabat} yp={yp} />}
        <path d={`M${X0} ${yp}H${X1}l${DX} ${DY}M${X1} ${yp}V${ym}`} fill="none" stroke={TINTA} strokeOpacity={0.5} strokeWidth={1} />
        <text x={X0 - 12} y={ya + (airAtas ? 17 : -6)} textAnchor="end" className="fill-ink" {...fs}>
          Ambang {AMBANG_AIR_CM} cm
        </text>
        {yAir != null ? (
          <text x={X0 - 12} y={yAir + (airAtas ? -6 : 17)} textAnchor="end" className={warnaAir} {...fs}>
            Muka air {g.label}
          </text>
        ) : (
          <text x={X0 - 12} y={ya + 40} textAnchor="end" className="fill-ink-2" {...fs}>
            Muka air:
            <tspan x={X0 - 12} dy={16}>
              Belum diukur
            </tspan>
          </text>
        )}
        <text x={X0 - 12} y={yp - 6} textAnchor="end" className="fill-ink-2" fontSize={14}>
          Permukaan
        </text>
      </svg>

      <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[13px] text-ink-2">
        {[
          ["#6B4A2E", "Gambut (simpanan karbon)"],
          ["#C9B48F", "Tanah mineral"],
          [AIR, "Muka air tanah (TMAT)"],
          [warnaBahan, labelBahan],
        ].map(([c, t]) => (
          <li key={t} className="flex items-center gap-1.5">
            <span aria-hidden className="h-3 w-3 shrink-0 rounded-sm border border-ink/40" style={{ background: c }} />
            {t}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[13px] text-ink-2">
        {tabatTeks}
        {mode === "tercatat" && tanggal ? ` · kunjungan ${fmtTanggal(tanggal)}` : ""}. Standar PP 57/2016: ambang baku kerusakan {AMBANG_AIR_CM} cm. Kedalaman gambut: ilustrasi.
      </p>
    </Card>
  );
}
