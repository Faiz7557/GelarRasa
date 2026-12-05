import { LEGENDA_KALIMAT } from "@/lib/copy";
import { cn } from "@/lib/cn";
import { C } from "./style";

const TIPE = [
  { cls: "bg-tipe-1", label: "Tipe 1 · jejak sekali di tahun kering" },
  { cls: "bg-tipe-2", label: "Tipe 2 · jejak di luar tahun kering ekstrem" },
  { cls: "bg-tipe-3", label: "Tipe 3 · kantong berulang" },
];

const KLASTER_NAS = [
  { warna: C.klaster1, label: "K1 · Tekanan Tinggi · Kemarau Ekstrem (10 prov., termasuk Kalteng, Kalsel & Sumsel)" },
  { warna: C.klaster2, label: "K2 · Tekanan Sedang · Tajam Kemarau (11 prov.)" },
  { warna: C.klaster3, label: "K3 · Puncak Lokal · Luas Kecil (4 prov.)" },
  { warna: C.klaster4, label: "K4 · Pola Tersebar · Non-Agu–Okt (7 prov., termasuk Riau)" },
  { warna: C.klaster0, label: "Nol Deteksi GWIS (DKI Jakarta)" },
];

/** Legenda peta: menyesuaikan mode blok lokal vs klaster nasional 33 provinsi. */
export function Legend({ className, view3d = false, nasional = false }: { className?: string; view3d?: boolean; nasional?: boolean }) {
  if (nasional) {
    return (
      <div className={cn("rounded-card border border-line bg-panel p-4 text-[13px] leading-[18px] text-ink-2", className)} aria-label="Legenda klaster nasional" role="group">
        <p className="mb-2 font-display text-[14px] font-semibold text-ink">Klaster Karhutla 33 Provinsi (Ward, k = 4)</p>
        <ul className="flex flex-col gap-2">
          {KLASTER_NAS.map((k) => (
            <li key={k.label} className="flex items-start gap-2">
              <span aria-hidden className="mt-1 h-3 w-5 shrink-0 rounded-sm border border-ink/20" style={{ backgroundColor: k.warna }} />
              <span>{k.label}</span>
            </li>
          ))}
          <li className="flex items-center gap-2">
            <span aria-hidden className="w-5 shrink-0 border-t-[2px] border-dashed border-ink" />
            Kotak Zoom-In Gambut h29v09 (klik untuk masuk)
          </li>
        </ul>
        <p className="mt-3 border-t border-line pt-2.5 text-[12px] text-ink-3">
          Sumber: GWIS/JRC Country Profile 2015–2024 (seluruh tutupan lahan; konsisten K-Means ARI = 1,00, silhouette = 0,36).
        </p>
      </div>
    );
  }

  return (
    <div className={cn("rounded-card border border-line bg-panel p-4 text-[13px] leading-[18px] text-ink-2", className)} aria-label="Legenda peta" role="group">
      <ul className="flex flex-col gap-2">
        {TIPE.map((t) => (
          <li key={t.label} className="flex items-center gap-2">
            <span aria-hidden className={cn("h-3 w-5 shrink-0 rounded-sm", t.cls)} />
            {t.label}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <span aria-hidden className={cn("h-3 w-5 shrink-0 rounded-sm", view3d ? "bg-[#8f3924]" : "border-[1.5px] border-hotspot")} />
          {view3d ? "Hotspot pengulangan (menara 15% lebih gelap)" : "Hotspot pengulangan (garis tepi tua)"}
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="w-5 shrink-0 border-t-[1.5px] border-dashed border-ink" />
          Jendela studi (MODIS h29v09)
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-3 w-5 shrink-0 rounded-sm" style={{ backgroundColor: C.daratan, backgroundImage: "linear-gradient(rgba(44,35,24,.09),rgba(44,35,24,.09))" }} />
          Di luar jendela studi
        </li>
      </ul>
      {view3d && (
        <div className="mt-3 flex items-end gap-3 border-t border-line pt-3">
          <div aria-hidden className="flex items-end gap-2">
            {[1, 5, 10].map((n) => (
              <div key={n} className="flex flex-col items-center gap-0.5">
                <div className="flex w-3 flex-col-reverse gap-px">
                  {Array.from({ length: n }, (_, i) => (
                    <span key={i} className="h-[3px] bg-tipe-3" />
                  ))}
                </div>
                <span className="text-[11px] tabular-nums text-ink-3">{n}</span>
              </div>
            ))}
          </div>
          <p className="font-medium text-ink">1 lantai = 1 tahun berjejak 2015–2024, bukan peluang terbakar.</p>
        </div>
      )}
      <p className="mt-3 border-t border-line pt-3 font-medium text-ink">Peta ini {LEGENDA_KALIMAT}.</p>
    </div>
  );
}
