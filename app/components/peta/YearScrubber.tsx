"use client";

import { cn } from "@/lib/cn";

const TAHUN_LIST = [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024] as const;
const KERING = new Set([2015, 2019, 2023]);

export function YearScrubber({
  tahunPilih,
  modeIrisan,
  onChange,
  onModeChange,
}: {
  tahunPilih: number[];
  modeIrisan: "all" | "any";
  onChange: (yrs: number[]) => void;
  onModeChange: (m: "all" | "any") => void;
}) {
  const toggle = (y: number) => {
    onChange(tahunPilih.includes(y) ? tahunPilih.filter((x) => x !== y) : [...tahunPilih, y].sort());
  };

  return (
    <div
      role="group"
      aria-label="Saring menurut tahun jejak dan irisan tahun"
      className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-line bg-panel px-3.5 py-2.5 text-[12px]"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 font-medium text-ink-2">Jejak tahun:</span>
        {TAHUN_LIST.map((y) => {
          const on = tahunPilih.includes(y);
          const ek = KERING.has(y);
          return (
            <button
              key={y}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(y)}
              title={ek ? `${y} (kemarau ekstrem)` : String(y)}
              className={cn(
                "relative flex h-7 items-center gap-1 rounded-control border px-2 font-mono text-[12px] font-medium tabular-nums transition-colors",
                on
                  ? "border-ink bg-ink text-white"
                  : ek
                    ? "border-aksen/45 bg-panel-2/80 text-ink hover:bg-panel-2"
                    : "border-line-2 bg-panel text-ink-2 hover:bg-panel-2 hover:text-ink",
              )}
            >
              {y}
              {ek && !on && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-aksen" />}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {tahunPilih.length >= 2 && (
          <div className="flex rounded-full border border-line-2 bg-panel-2 p-0.5">
            <button
              type="button"
              aria-pressed={modeIrisan === "all"}
              onClick={() => onModeChange("all")}
              className={cn("rounded-full px-2 py-0.5 font-medium", modeIrisan === "all" ? "bg-ink text-white" : "text-ink-2")}
            >
              Irisan (&cap; semua)
            </button>
            <button
              type="button"
              aria-pressed={modeIrisan === "any"}
              onClick={() => onModeChange("any")}
              className={cn("rounded-full px-2 py-0.5 font-medium", modeIrisan === "any" ? "bg-ink text-white" : "text-ink-2")}
            >
              Gabungan (&cup;)
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            onModeChange("all");
            onChange(tahunPilih.length === 2 && tahunPilih[0] === 2019 && tahunPilih[1] === 2023 ? [] : [2019, 2023]);
          }}
          className={cn(
            "rounded-full border px-2.5 py-1 font-medium transition-colors",
            tahunPilih.length === 2 && tahunPilih[0] === 2019 && tahunPilih[1] === 2023 && modeIrisan === "all"
              ? "border-aksen bg-aksen text-white"
              : "border-line-2 bg-ground/80 text-ink-2 hover:text-ink",
          )}
        >
          2019 &cap; 2023
        </button>
        <button
          type="button"
          onClick={() => {
            onModeChange("all");
            onChange(tahunPilih.length === 3 && tahunPilih.includes(2015) && tahunPilih.includes(2019) && tahunPilih.includes(2023) ? [] : [2015, 2019, 2023]);
          }}
          className={cn(
            "rounded-full border px-2.5 py-1 font-medium transition-colors",
            tahunPilih.length === 3 && tahunPilih.includes(2015) && tahunPilih.includes(2019) && tahunPilih.includes(2023) && modeIrisan === "all"
              ? "border-aksen bg-aksen text-white"
              : "border-line-2 bg-ground/80 text-ink-2 hover:text-ink",
          )}
        >
          2015 &cap; 2019 &cap; 2023
        </button>
        {tahunPilih.length > 0 && (
          <button type="button" onClick={() => onChange([])} className="px-1.5 font-medium text-ink-3 underline hover:text-ink">
            Reset tahun
          </button>
        )}
      </div>
    </div>
  );
}
