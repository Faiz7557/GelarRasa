import { notFound } from "next/navigation";
import { AlertTriangle, CalendarCheck2, CircleCheck, CircleHelp, MapPin, Shield } from "lucide-react";
import { AnswerCard } from "@/components/blok/AnswerCard";
import { BlockActions } from "@/components/blok/BlockActions";
import { BlockMiniMap } from "@/components/blok/BlockMiniMap";
import { PeatSection } from "@/components/blok/PeatSection";
import { DotIndicator, type Indikator } from "@/components/blok/DotIndicator";
import { persentil } from "@/components/blok/percentiles";
import { Timeline, peristiwa } from "@/components/blok/Timeline";
import { YearStrip } from "@/components/blok/YearStrip";
import type { MapPinItem } from "@/components/map/BlockMapInner";
import { Badge } from "@/components/ui/Badge";
import { Card, CardTitle } from "@/components/ui/Card";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { StepperTABAT } from "@/components/ui/StepperTABAT";
import { getSession } from "@/lib/auth";
import { LABEL_KAWASAN, LABEL_KELAS, LABEL_VEGETASI, type Kawasan, type Kelas, type Vegetasi } from "@/lib/copy";
import { getBlok } from "@/lib/data";
import { fmtNum, fmtPct, fmtTanggal } from "@/lib/format";
import { AMBANG_AIR_CM } from "@/lib/rules";

export const dynamic = "force-dynamic";

const LABEL_TIPE: Record<number, string> = {
  1: "Jejak sekali di tahun kering",
  2: "Jejak di luar tahun kering ekstrem",
  3: "Kantong berulang",
};

const WARNA_KONDISI: Record<string, string> = {
  baik: "#3F6B3A",
  rembes: "#D4943A",
  rusak: "#A8432A",
  jebol: "#8A2A1A",
};

export default async function Blok({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  if (!/^\d{1,9}$/.test(raw)) notFound();
  const d = getBlok(Number(raw));
  if (!d) notFound();

  const b = d.block as Record<string, number | string>;
  const num = (k: string) => Number(b[k] ?? 0);
  const id = num("block_id");
  const tipe = num("tipe");
  const sesi = await getSession();
  const bisaBuat = sesi?.id === "koordinator" || sesi?.id === "kampus";

  const fullObs = num("full_obs_years");
  const indikator: Indikator[] = [
    { label: "Bagian berjejak", nilai: fmtPct(num("ever_pct")), persentil: persentil("ever_pct", num("ever_pct")) },
    { label: "Bagian berulang", nilai: fmtPct(num("repeated_pct")), persentil: persentil("repeated_pct", num("repeated_pct")) },
    { label: "Tahun positif terbanyak", nilai: `${num("max_years")} tahun`, persentil: persentil("max_years", num("max_years")) },
    { label: "Jejak thn kering ekstrem", nilai: fmtPct(num("elnino_pct")), persentil: persentil("elnino_pct", num("elnino_pct")) },
    { label: "Jejak terakhir", nilai: num("last_year") ? String(num("last_year")) : "-", persentil: persentil("last_year", num("last_year")) },
    {
      label: "Kelengkapan pengamatan",
      nilai: `${fmtNum(fullObs, Number.isInteger(fullObs) ? 0 : 1)} dari 10 tahun`,
      persentil: persentil("full_obs_years", fullObs),
      peringatan: fullObs < 4 ? "Pengamatan bolong, jangan turunkan prioritas." : undefined,
    },
  ];

  const kunj = d.kunjungan;
  const terakhir = kunj[0];
  const air = d.status_air;
  const tugas = d.tugas;
  const lat = num("lat");
  const lon = num("lon");
  const kab = (d.kab as { nama?: string } | null)?.nama ?? "-";
  const tabat = d.tabat;
  const konteks = d.konteks;

  const tbAktif = tabat.find((t) => t.tabat_id === terakhir?.tabat_id) ?? tabat[0] ?? null;
  const vegTerkini = (terakhir?.vegetasi ?? konteks?.vegetasi ?? null) as Vegetasi | null;

  const mapPins: MapPinItem[] = [
    ...tabat.map((t) => ({
      id: t.tabat_id,
      lon: t.lon,
      lat: t.lat,
      simbol: "tabat" as const,
      warna: WARNA_KONDISI[t.kondisi_terkini] ?? "#D4943A",
      label: `${t.tabat_id} · ${t.bahan.replaceAll("_", " ")} (${t.kondisi_terkini.replaceAll("_", " ")})`,
    })),
    ...kunj
      .filter((k) => k.lon != null && k.lat != null)
      .slice(0, 3)
      .map((k) => ({
        id: k.kunjungan_id,
        lon: Number(k.lon),
        lat: Number(k.lat),
        simbol: "kunjungan" as const,
        warna: "#2F5E7A",
        label: `Kunjungan ${k.jenis} (${fmtTanggal(k.tanggal)})${k.muka_air_cm != null ? ` · TMAT ${k.muka_air_cm} cm` : ""}`,
      })),
  ];

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-3">
        <StepperTABAT aktif={1} blockId={id} />
        <h1 className="font-display text-[24px] font-bold leading-[30px] text-ink underline decoration-sorot decoration-[3px] underline-offset-8 sm:text-[28px] sm:leading-[34px]">
          Blok {id} · {kab} · {LABEL_KELAS[b.kelas as Kelas] ?? String(b.kelas)}
        </h1>
        <div className="flex flex-wrap gap-2">
          {tipe > 0 && <Badge varian="netral">{LABEL_TIPE[tipe]}</Badge>}
          {num("hotspot") === 1 && <Badge varian="telat">Hotspot pengulangan (Gi*)</Badge>}
          {d.siap && <Badge varian="siap">Siap pra-1 Agustus</Badge>}
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="lg:col-start-1">
          <AnswerCard jawaban={d.jawaban} urgensi={d.urgensi} />
        </div>

        {/* Kartu Kewenangan Kawasan, Vegetasi Permukaan, Kebutuhan & Jadwal Cek Ulang */}
        {konteks && (
          <div className="lg:col-start-1">
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <Shield size={18} className="text-aksen" aria-hidden />
                  Kewenangan kawasan, tutupan &amp; tindak lanjut
                </CardTitle>
                <DemoBadge />
              </div>
              <dl className="mt-3 grid gap-3 text-[14px] sm:grid-cols-2">
                <div className="rounded-control bg-panel-2 p-3">
                  <dt className="text-[12px] text-ink-3">Status kawasan &amp; penanggung jawab</dt>
                  <dd className="mt-0.5 font-semibold text-ink">{LABEL_KAWASAN[konteks.kawasan as Kawasan] ?? konteks.kawasan}</dd>
                  <p className="text-[13px] text-ink-2">{konteks.pemangku}</p>
                </div>
                <div className="rounded-control bg-panel-2 p-3">
                  <dt className="text-[12px] text-ink-3">Tutupan bahan bakar permukaan</dt>
                  <dd className="mt-0.5 font-semibold text-ink">{vegTerkini ? LABEL_VEGETASI[vegTerkini] ?? vegTerkini : "Belum dicatat"}</dd>
                  <p className="text-[13px] text-ink-2">
                    {vegTerkini === "semak_pakis" ? "Rawan sulutan permukaan saat kemarau" : "Dipantau bersama muka air tanah"}
                  </p>
                </div>
                <div className="rounded-control bg-panel-2 p-3">
                  <dt className="text-[12px] text-ink-3">Kebutuhan intervensi lapangan</dt>
                  <dd className="mt-0.5 font-medium text-ink">{konteks.kebutuhan}</dd>
                </div>
                <div className="rounded-control bg-panel-2 p-3">
                  <dt className="flex items-center gap-1.5 text-[12px] text-ink-3">
                    <CalendarCheck2 size={14} aria-hidden />
                    Jadwal pemeriksaan ulang pra-1 Agustus
                  </dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    {konteks.cek_ulang
                      ? `Terjadwal ${fmtTanggal(konteks.cek_ulang)} (verifikasi TMAT jelang puncak Agu–Okt)`
                      : "Dijadwalkan otomatis setelah intervensi awal selesai"}
                  </dd>
                </div>
              </dl>
            </Card>
          </div>
        )}

        <div className="lg:col-start-1">
          <PeatSection
            mukaAirCm={terakhir?.muka_air_cm ?? null}
            kondisiTabat={terakhir?.kondisi_tabat ?? tbAktif?.kondisi_terkini ?? null}
            bahanTabat={tbAktif?.bahan ?? null}
            tabatId={terakhir?.tabat_id ?? tbAktif?.tabat_id ?? null}
            tanggal={terakhir?.tanggal ?? null}
          />
        </div>

        <div className="flex flex-col gap-5 lg:col-start-2 lg:row-start-1 lg:row-span-6">
          <Card padded={false} className="overflow-hidden">
            <BlockMiniMap id={id} lon={lon} lat={lat} markers={mapPins} />
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Sekat kanal (tabat) di blok ini</CardTitle>
              <DemoBadge />
            </div>
            {tabat.length === 0 ? (
              <p className="mt-2 text-ink-2">Belum ada sekat kanal tercatat.</p>
            ) : (
              <ul className="mt-2 flex flex-col divide-y divide-line">
                {tabat.map((t) => {
                  const berubah = t.kondisi_terkini !== t.kondisi_awal;
                  return (
                    <li key={t.tabat_id} className="flex items-center justify-between gap-3 py-2 text-[14px]">
                      <div>
                        <span className="font-mono font-medium text-ink">{t.tabat_id}</span>
                        <span className="ml-2 text-[13px] text-ink-3">{t.bahan.replaceAll("_", " ")}</span>
                      </div>
                      <span className="text-right text-[13px] text-ink-2">
                        {berubah ? (
                          <>
                            <span className="line-through text-ink-3">{t.kondisi_awal}</span> &rarr;{" "}
                            <strong className="font-semibold text-siap-ink">{t.kondisi_terkini}</strong>
                          </>
                        ) : (
                          t.kondisi_terkini.replaceAll("_", " ")
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Kunjungan &amp; dokumentasi terakhir</CardTitle>
              <DemoBadge />
            </div>
            {!terakhir ? (
              <p className="mt-2 text-ink-2">Belum diperiksa musim ini.</p>
            ) : (
              <div className="mt-2 flex flex-col gap-2">
                <p className="text-[13px] text-ink-2">{fmtTanggal(terakhir.tanggal)}</p>
                <p className="flex flex-wrap items-center gap-2 text-[14px] text-ink">
                  {terakhir.muka_air_cm == null
                    ? "Muka air belum diukur"
                    : `Muka air ${fmtNum(terakhir.muka_air_cm)} cm (ambang ${AMBANG_AIR_CM} cm)`}
                  {air === "aman" && (
                    <Badge varian="siap" className="gap-1">
                      <CircleCheck aria-hidden className="h-3.5 w-3.5" /> Aman (&le;40 cm)
                    </Badge>
                  )}
                  {air === "kering" && (
                    <Badge varian="telat" className="gap-1">
                      <AlertTriangle aria-hidden className="h-3.5 w-3.5" /> Kering (&gt;40 cm)
                    </Badge>
                  )}
                  {air === "belum" && (
                    <Badge varian="netral" className="gap-1">
                      <CircleHelp aria-hidden className="h-3.5 w-3.5" /> Belum diukur
                    </Badge>
                  )}
                </p>
                {terakhir.foto && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={terakhir.foto}
                    alt={`Dokumentasi lapangan blok ${id}`}
                    className="mt-1 w-full rounded-control border border-line bg-panel-2 object-contain"
                  />
                )}
              </div>
            )}
          </Card>

          <Card>
            <CardTitle className="flex items-center gap-2">
              <MapPin aria-hidden className="h-5 w-5 text-ink-3" />
              Aksi cepat
            </CardTitle>
            <p className="mt-1 font-mono text-[13px] text-ink-3 tabular-nums">
              {lat.toFixed(5)}, {lon.toFixed(5)}
            </p>
            <div className="mt-3">
              <BlockActions id={id} lat={lat} lon={lon} bisaBuat={bisaBuat} />
            </div>
          </Card>
        </div>

        <div className="lg:col-start-1">
          <YearStrip years={d.years} maskCells={num("mask_cells")} />
        </div>
        <div className="lg:col-start-1">
          <DotIndicator item={indikator} />
        </div>
        <div className="lg:col-start-1">
          <Timeline
            item={peristiwa(
              kunj,
              tugas as unknown as Parameters<typeof peristiwa>[1],
              d.aktivitas as Parameters<typeof peristiwa>[2],
            )}
          />
        </div>
      </div>
    </div>
  );
}
