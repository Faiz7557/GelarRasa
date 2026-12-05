"use client";

import { useRouter } from "next/navigation";
import BlockMap from "@/components/map/BlockMap";
import type { MapPinItem } from "@/components/map/BlockMapInner";

export function BlockMiniMap({
  id,
  lon,
  lat,
  markers = [],
}: {
  id: number;
  lon: number;
  lat: number;
  markers?: MapPinItem[];
}) {
  const router = useRouter();
  return (
    <div>
      <BlockMap
        highlightId={id}
        focus={[lon, lat]}
        inset={false}
        compactControls
        markers={markers}
        onBlockClick={(nextId) => {
          if (nextId !== id) router.push(`/blok/${nextId}`);
        }}
        height={250}
        className="w-full rounded-b-none border-0"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-panel px-3 py-2 text-[12px] text-ink-2">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-[2px] border border-ink bg-sorot" />
          Sekat tabat
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full border border-ink bg-[#2F5E7A]" />
          Titik kunjungan
        </span>
        <span className="text-ink-3">Klik blok tetangga untuk pindah</span>
      </div>
    </div>
  );
}
