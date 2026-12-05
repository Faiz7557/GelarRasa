import { JUDUL_LAYAR, LABEL_ALASAN, type Alasan } from "@/lib/copy";
import { getFacts, getMeta } from "@/lib/data";
import { getEksternal, getMusim, getObsHistogram, getPenolakan, getResilientData } from "@/lib/cekdata";
import { getReplayData } from "@/lib/replay";
import { AMBANG_AIR_CM, JEDA, LEAD_AKSES } from "@/lib/rules";
import { fmtHa, fmtNum, fmtPct, fmtTanggal } from "@/lib/format";
import { ReplayPlayer } from "@/components/bukti/ReplayPlayer";
import { ReplayStats } from "@/components/bukti/ReplayStats";
import { ReplayCurve } from "@/components/bukti/ReplayCurve";
import { ResilientExplorer } from "@/components/bukti/ResilientExplorer";
import { ObsHistogram, SeasonChart } from "@/components/data/Charts";
import { Card, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { EmptyState } from "@/components/ui/EmptyState";

export const dynamic = "force-dynamic";

const SUMBER_ALASAN: Record<string, string> = {
  pilih: "dipilih petugas",
  ai: "disarankan AI, dikonfirmasi petugas",
  kata_kunci: "dari kata kunci catatan",
};

export default function Bukti() {
  const d = getReplayData();
  const n = d.skenario.find((s) => s.skenario === "berulang_2015_22")?.blok ?? d.hitung.prioritas;
  const m = getMeta();
  const f = Object.fromEntries(getFacts().map((x) => [x.key, x.value]));
  const res = getResilientData();
  const { bins, prioritasKurang4, prioritasTotal } = getObsHistogram();
  const musim = getMusim();
  const tolak = getPenolakan();
  const eks = getEksternal();
  const blockHa = Number(m.block_ha);

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-[28px] font-bold leading-[34px] text-ink underline decoration-sorot decoration-[3px] underline-offset-8">
          {JUDUL_LAYAR.bukti}
        </h1>
        <p className="text-[16px] leading-6 text-ink-2">
          Membuktikan ketajaman urutan prioritas dengan uji mundur bebas kebocoran data, rekonsiliasi luas berulang, serta uji ketahanan satelit.
        </p>
        <nav aria-label="Lompat ke bagian bukti" className="flex flex-wrap gap-2 pt-1 text-[13px]">
          {[
            ["#uji-mundur", "1. Putar Ulang & Uji Mundur"],
            ["#ketahanan", "2. Rekonsiliasi & Ketahanan Data (RQ2–RQ3)"],
            ["#observasi-musim", "3. Observasi, Musim & Umpan Balik"],
            ["#metodologi", "4. Asumsi, Sumber & Batasan"],
          ].map(([href, label]) => (
            <a key={href} href={href} className="rounded-full border border-line-2 bg-panel px-3 py-1 font-medium text-ink-2 hover:bg-panel-2 hover:text-ink">
              {label}
            </a>
          ))}
        </nav>
      </header>

      {/* 1. Putar Ulang 2023 + Multi-Backtest 2023 & 2019 */}
      <section id="uji-mundur" className="scroll-mt-24 grid gap-4 lg:grid-cols-[3fr_2fr]">
        <ReplayPlayer blok={d.blok} hitung={d.hitung} />
        <div className="flex min-w-0 flex-col gap-4">
          <ReplayStats
            skenario={d.skenario}
            upgraded={d.upgraded}
            dekomposisi={{
              berulang: f.dekomposisi_2023_berulang_pct ?? 46.2,
              sekali: f.dekomposisi_2023_sekali_pct ?? 38.5,
              baru: f.dekomposisi_2023_baru_pct ?? 15.4,
            }}
          />
          <ReplayCurve kurva={d.kurva} nBerulang={n} />
        </div>
      </section>

      {/* 2. Rekonsiliasi Luas (RQ2) + Pasangan Tahun & Sensitivitas QA/Mask (RQ3) */}
      <ResilientExplorer
        funnel={{
          totalMaskHa: f.total_mask_ha ?? 2980171,
          luasUnikHa: f.luas_unik_ha ?? 512927,
          luasBerulangHa: f.luas_berulang_ha ?? 144208,
          bagianBerulangPct: f.bagian_berulang_pct ?? 28.11,
          jumlahTahunanHa: f.jumlah_tahunan_ha ?? 688045,
          surplusHaThn: f.surplus_ha_thn ?? 175119,
          blokBerulangHa: f.blok_berulang_ha ?? 132294,
          hotspotBerulangHa: f.hotspot_berulang_ha ?? 102864,
          hotspotPctLuas: f.hotspot_pct_luas ?? 77.8,
          pulpisBerulangHa: f.pulpis_berulang_ha ?? 59482,
          pulpisP1Blok: f.pulpis_p1_blok ?? 157,
          pulpisP1Pct: f.pulpis_p1_pct ?? 43.9,
          moranI: f.moran_I ?? 0.69,
          rasioAcak: f.rasio_acak ?? 2.81,
          pToroidal: f.p_toroidal ?? 0.011,
          intiRasio: f.inti_3x3_rasio ?? 5.05,
          klasterSil: f.klaster_bebas_bias_sil ?? 0.45,
          klasterAri: f.klaster_bebas_bias_ari ?? 0.93,
        }}
        qa={res.qa}
        overlaps={res.overlaps}
      />

      {/* 3. Visual Kelengkapan Observasi, Musim Agu-Okt, & Umpan Balik Penolakan */}
      <section id="observasi-musim" className="scroll-mt-24 grid gap-4 lg:grid-cols-2">
        <Card className="text-[14px] text-ink-2">
          <CardTitle>Kelengkapan pengamatan satelit (2015–2024)</CardTitle>
          <p className="mt-1.5">
            Blok tanpa jejak bukan bukti bebas kebakaran karena tertutup awan/asap. Sebanyak{" "}
            <strong className="text-ink">{fmtNum(prioritasKurang4)} dari {fmtNum(prioritasTotal)}</strong> blok prioritas (P1+P2) teramati lengkap &lt; 4 tahun — sehingga observasi rendah dijadikan peringatan lapangan, bukan alasan menurunkan prioritas.
          </p>
          <div className="mt-3">
            <ObsHistogram bins={bins} />
          </div>
        </Card>

        <Card className="text-[14px] text-ink-2">
          <CardTitle>Konsentrasi musim kering: {fmtPct(f.agu_okt_pct ?? 95.5)} pada Agustus–Oktober</CardTitle>
          <p className="mt-1.5">
            Pola bulanan GWIS Kalteng–Kalsel (konsisten dengan MODIS–BIG jendela studi {fmtPct(f.agu_okt_jendela_pct ?? 95.2)}) membuktikan jendela kerja pencegahan harus tuntas sebelum <strong className="text-ink">1 Agustus</strong>.
          </p>
          <div className="mt-3">
            <SeasonChart data={musim} />
          </div>
        </Card>
      </section>

      <Card className="text-[14px] text-ink-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Umpan balik dari alasan penolakan lapangan (kalibrasi peta tahun berikutnya)</CardTitle>
          <DemoBadge />
        </div>
        {tolak.total === 0 ? (
          <div className="mt-3">
            <EmptyState pesan="Belum ada usulan ditolak." />
          </div>
        ) : (
          <div className="mt-3 grid gap-4 lg:grid-cols-2">
            <div>
              <p className="mb-2">
                <strong className="text-ink">{fmtNum(tolak.total)}</strong> usulan ditolak ({tolak.perSumber.map((s) => `${SUMBER_ALASAN[s.sumber] ?? s.sumber}: ${fmtNum(s.n)}`).join(", ")}).
              </p>
              <ul className="divide-y divide-line rounded-control border border-line bg-panel-2 px-3">
                {tolak.perAlasan.map((r) => (
                  <li key={r.alasan} className="flex justify-between gap-2 py-2">
                    <span>{LABEL_ALASAN[r.alasan as Alasan] ?? r.alasan}</span>
                    <strong className="tabular-nums text-ink">{fmtNum(r.n)}</strong>
                  </li>
                ))}
              </ul>
            </div>
            {tolak.contoh.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="font-medium text-ink">Catatan penolakan terbaru:</p>
                {tolak.contoh.map((c, i) => (
                  <div key={i} className="rounded-control border border-line bg-panel-2 p-2.5 text-[13px]">
                    <Badge>{LABEL_ALASAN[c.alasan as Alasan] ?? c.alasan}</Badge>{" "}
                    <span className="mt-1.5 block leading-5 text-ink-2">{c.catatan}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* 4. Akordeon ringkas untuk Asumsi, Sumber Eksternal, & Batas Kejujuran */}
      <section id="metodologi" className="scroll-mt-24 flex flex-col gap-3">
        <details className="rounded-card border border-line bg-panel" open>
          <summary className="cursor-pointer px-4 py-3 font-display text-[16px] font-semibold text-ink">
            Batas Kejujuran Ilmiah &amp; Apa yang TABAT Tidak Lakukan
          </summary>
          <ul className="grid gap-2 border-t border-line px-4 py-3 text-[14px] text-ink-2 sm:grid-cols-2">
            <li>• <strong className="text-ink">Bukan ramalan kebakaran:</strong> hotspot &amp; menara 3D menunjukkan riwayat pengulangan 2015–2024, bukan peluang api tahun ini.</li>
            <li>• <strong className="text-ink">Tidak mengklaim penurunan emisi:</strong> Pilot F0 mengukur kesiapan proses pra-Agustus; dampak emisi butuh evaluasi multi-musim tersendiri.</li>
            <li>• <strong className="text-ink">Batas jendela studi:</strong> tile MODIS h29v09 mencakup mayoritas Kalteng &amp; tepian Kalsel/Kalbar/Kaltim, bukan seluruh Indonesia.</li>
            <li>• <strong className="text-ink">Transparansi data demo:</strong> seluruh tugas, akses, TMAT, dan dokumentasi lapangan pada prototipe ini adalah simulasi fiktif <DemoBadge />.</li>
          </ul>
        </details>

        <details className="rounded-card border border-line bg-panel">
          <summary className="cursor-pointer px-4 py-3 font-display text-[16px] font-semibold text-ink">
            Asumsi Operasional &amp; Desain Grid Blok 2,3 km
          </summary>
          <ul className="flex flex-col gap-2 border-t border-line px-4 py-3 text-[14px] text-ink-2">
            <li>• Tanggal acuan simulasi: <strong className="text-ink">{fmtTanggal(m.as_of)}</strong> menuju tenggat keras <strong className="text-ink">{fmtTanggal(m.deadline)}</strong> <DemoBadge />.</li>
            <li>• Batas aman periksa = 1 Agustus dikurangi waktu tempuh akses (jalan {LEAD_AKSES.jalan} hr, sungai {LEAD_AKSES.sungai} hr, sulit {LEAD_AKSES.sulit} hr) dan jeda {JEDA} hari.</li>
            <li>• Standar hidrologi: blok baru berstatus <strong className="text-ink">Siap</strong> bila kunjungan terakhir sebelum tenggat menunjukkan <strong className="text-ink">TMAT &le; {AMBANG_AIR_CM} cm</strong> (PP 57/2016), sekat kanal baik, dan bukti disahkan.</li>
            <li>• Satu blok = 5&times;5 sel MODIS (&plusmn;{fmtHa(blockHa, 1)}) dan diurutkan transparan tanpa bobot tersembunyi (sel berulang &rarr; tahun terakhir &rarr; Gi* &rarr; kode blok).</li>
          </ul>
        </details>

        <details className="rounded-card border border-line bg-panel">
          <summary className="cursor-pointer px-4 py-3 font-display text-[16px] font-semibold text-ink">
            Sumber Data Primer &amp; Konteks Celah Lapangan Eksternal (38% · 60% · 70%)
          </summary>
          <div className="flex flex-col gap-3 border-t border-line px-4 py-3 text-[14px] text-ink-2">
            <p>
              <strong className="text-ink">Data Spasial &amp; Resmi:</strong> NASA/USGS MODIS MCD64A1.061 (120 berkas bulanan 2015–2024), BIG Peta Lahan Gambut layer 6, GWIS/JRC Country Profile, GADM 4.1, RKTN Permenhut 8/2026, dan PKHL 2023.
            </p>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {eks.map((e) => (
                <div key={e.key} className="rounded-control border border-line bg-panel-2 p-3 text-[13px]">
                  <p className="font-display text-[20px] font-bold text-aksen">{fmtPct(e.persen)}</p>
                  <p className="mt-0.5 text-ink">{e.ukuran}</p>
                  <p className="mt-1.5 text-[12px] text-ink-3">
                    {e.sumber}{" "}
                    {e.tautan && (
                      <a href={e.tautan} target="_blank" rel="noreferrer" className="underline">
                        Tautan
                      </a>
                    )}{" "}
                    {e.status && <Badge varian="segera">{e.status}</Badge>}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </details>
      </section>
    </div>
  );
}
