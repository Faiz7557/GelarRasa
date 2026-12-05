import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getBlok, getMeta } from "@/lib/data";
import { LABEL_KAWASAN, LABEL_KELAS, LABEL_VEGETASI, type Kawasan, type Kelas, type Vegetasi } from "@/lib/copy";
import { fmtNum, fmtPct, fmtTanggal } from "@/lib/format";
import { qrSvgPath } from "@/lib/qr";
import { AMBANG_AIR_CM } from "@/lib/rules";
import { PrintButton } from "./PrintButton";

export const dynamic = "force-dynamic";

export default async function CetakBlok({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  if (!/^\d{1,9}$/.test(raw)) notFound();
  const id = Number(raw);
  const d = getBlok(id);
  if (!d) notFound();

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "gelarrasa.vercel.app";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const baseUrl = host.startsWith("localhost") ? "https://gelarrasa.vercel.app" : `${proto}://${host}`;
  const qrUrl = `${baseUrl}/lapangan?blok=${id}`;
  const qr = qrSvgPath(qrUrl, 2);

  const b = d.block as Record<string, number | string>;
  const kab = (d.kab as { nama?: string } | null)?.nama ?? "-";
  const m = getMeta();
  const kx = d.konteks;

  return (
    <div className="min-h-screen bg-white px-4 py-6 text-[#1f1a14] print:p-0">
      <div className="mx-auto mb-5 flex max-w-[800px] flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-ground p-3 print:hidden">
        <Link href={`/blok/${id}`} className="inline-flex items-center gap-1.5 text-[14px] font-medium text-ink underline">
          <ArrowLeft size={16} aria-hidden />
          Kembali ke Kartu Lokasi Blok {id}
        </Link>
        <PrintButton />
      </div>

      <article className="mx-auto max-w-[800px] rounded-card border-2 border-[#2c2318] bg-white p-6 print:rounded-none print:border print:p-4">
        <header className="flex items-start justify-between gap-4 border-b-2 border-[#2c2318] pb-4">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#a8432a]">
              TABAT · Lembar Kerja Lapangan Luring (Cadangan Cetak Pra-1 Agustus)
            </p>
            <h1 className="mt-1 font-display text-[24px] font-extrabold leading-7">
              Blok #{id} · {kab} · {LABEL_KELAS[b.kelas as Kelas] ?? String(b.kelas)}
            </h1>
            <p className="mt-1 text-[13px] text-[#5c4e3e]">
              Koordinat tengah blok:{" "}
              <strong className="font-mono text-[#1f1a14]">
                {Number(b.lat).toFixed(5)}, {Number(b.lon).toFixed(5)}
              </strong>{" "}
              · Tenggat aman: <strong>{fmtTanggal(d.tenggat)}</strong> (target selesai sebelum {fmtTanggal(m.deadline)})
            </p>
            <p className="mt-0.5 text-[12px] text-[#6b5a48]">
              Catatan: Riwayat jejak adalah data satelit MODIS–BIG 2015–2024; data tabat, akses, dan kewenangan di bawah adalah simulasi demo.
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-center rounded-control border border-[#2c2318] p-2 text-center">
            <svg viewBox={`0 0 ${qr.viewBox} ${qr.viewBox}`} className="h-24 w-24" role="img" aria-label={`QR menuju formulir lapangan blok ${id}`}>
              <rect width={qr.viewBox} height={qr.viewBox} fill="#ffffff" />
              <path d={qr.path} fill="#1f1a14" />
            </svg>
            <span className="mt-1 font-mono text-[9px] font-semibold">PINDAI SINKRON HP</span>
          </div>
        </header>

        <section className="mt-4 grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-4">
          <div className="rounded-control border border-[#cdbfa8] p-2.5">
            <p className="text-[11px] text-[#6b5a48]">Riwayat 2015–2024</p>
            <p className="font-bold">{d.years.filter((y) => y.pos_cells > 0).length}/10 tahun positif</p>
            <p className="text-[11px]">{fmtPct(Number(b.repeated_pct))} sel berulang</p>
          </div>
          <div className="rounded-control border border-[#cdbfa8] p-2.5">
            <p className="text-[11px] text-[#6b5a48]">Jejak Terakhir &amp; Obs</p>
            <p className="font-bold">Tahun {Number(b.last_year) || "-"}</p>
            <p className="text-[11px]">Obs lengkap {fmtNum(Number(b.full_obs_years), 1)}/10 thn</p>
          </div>
          <div className="rounded-control border border-[#cdbfa8] p-2.5">
            <p className="text-[11px] text-[#6b5a48]">Kewenangan (DEMO)</p>
            <p className="font-bold">{kx ? LABEL_KAWASAN[kx.kawasan as Kawasan] ?? kx.kawasan : "-"}</p>
            <p className="text-[11px]">{kx?.pemangku ?? "-"}</p>
          </div>
          <div className="rounded-control border border-[#cdbfa8] p-2.5">
            <p className="text-[11px] text-[#6b5a48]">Akses &amp; Tutupan (DEMO)</p>
            <p className="font-bold">Akses {d.akses ?? "-"}</p>
            <p className="text-[11px]">{kx ? LABEL_VEGETASI[kx.vegetasi as Vegetasi] ?? kx.vegetasi : "-"}</p>
          </div>
        </section>

        <section className="mt-4">
          <h2 className="font-display text-[15px] font-bold">1. Daftar Sekat Kanal (Tabat) untuk Diperiksa di Blok Ini</h2>
          <table className="mt-2 w-full border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b-2 border-[#2c2318] bg-[#f0e6d3]">
                <th className="p-2">Kode Sekat</th>
                <th className="p-2">Bahan</th>
                <th className="p-2">Koordinat GPS</th>
                <th className="p-2">Status Terakhir</th>
                <th className="p-2">Hasil Cek Lapangan (Centang Satu)</th>
              </tr>
            </thead>
            <tbody>
              {d.tabat.length === 0 ? (
                <tr className="border-b border-[#cdbfa8]">
                  <td colSpan={5} className="p-2.5">
                    Belum ada sekat tercatat — telusuri titik parit/kanal terbuka: &#9744; Ada kanal perlu sekat baru &nbsp; &#9744; Tidak ada kanal
                  </td>
                </tr>
              ) : (
                d.tabat.map((t) => (
                  <tr key={t.tabat_id} className="border-b border-[#cdbfa8]">
                    <td className="p-2 font-mono font-bold">{t.tabat_id}</td>
                    <td className="p-2">{t.bahan.replaceAll("_", " ")}</td>
                    <td className="p-2 font-mono">
                      {t.lat.toFixed(5)}, {t.lon.toFixed(5)}
                    </td>
                    <td className="p-2">{t.kondisi_terkini}</td>
                    <td className="p-2 font-medium">&#9744; Baik &nbsp; &#9744; Rembes &nbsp; &#9744; Rusak &nbsp; &#9744; Jebol</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        <section className="mt-5">
          <h2 className="font-display text-[15px] font-bold">
            2. Isian Pengukuran Lapangan Manual (Standar PP 57/2016: Ambang Aman &le; {AMBANG_AIR_CM} cm)
          </h2>
          <div className="mt-2 grid grid-cols-2 gap-3 rounded-control border border-[#2c2318] p-3 text-[13px]">
            <div>
              <p>Tanggal &amp; Jam Kunjungan: _______________________</p>
              <p className="mt-3">Nama Ketua Regu / MPA: _______________________</p>
              <p className="mt-3">
                Tinggi Muka Air Tanah (TMAT): <strong>________ cm</strong> di bawah permukaan
              </p>
              <p className="mt-1 text-[11px] text-[#5c4e3e]">(&#9744; Aman &le; 40 cm &nbsp; | &nbsp; &#9744; Kering Rawan &gt; 40 cm — wajib usul pembasahan/rawat)</p>
            </div>
            <div>
              <p>Tutupan Permukaan Saat Ini:</p>
              <p className="mt-1 text-[12px]">&#9744; Semak &amp; pakis kering &nbsp; &#9744; Belukar rawa &nbsp; &#9744; Kebun &nbsp; &#9744; Hutan sekunder</p>
              <p className="mt-3">Akses Aktual ke Lokasi:</p>
              <p className="mt-1 text-[12px]">&#9744; Jalan darat &nbsp; &#9744; Sungai/perahu &nbsp; &#9744; Sulit &nbsp; &#9744; Terputus</p>
            </div>
            <div className="col-span-2 border-t border-[#cdbfa8] pt-2">
              <p>Catatan Kebutuhan Tindakan &amp; Bahan (papan/karung/pompa): ____________________________________________________</p>
              <div className="mt-6 flex justify-between text-[12px]">
                <span>Tanda Tangan Pemeriksa (MPA / Manggala Agni): ______________</span>
                <span>Mengetahui Koordinator (KPH / DLH): ______________</span>
              </div>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}
