// Tautan WhatsApp (wa.me) untuk menugaskan blok tunggal maupun kolektif. Murni: tidak mengirim apa pun tanpa klik pengguna.
import { fmtTanggal } from "./format";

export interface WaTugas {
  block_id: number;
  kab: string | null;
  lat: number | null;
  lon: number | null;
  tenggat: string;
  jenisLabel: string;
  pemangku?: string | null;
}

export function buildWaLink(penerima: { nama: string; wa: string }, t: WaTugas, baseUrl: string): string {
  const root = baseUrl.replace(/\/$/, "");
  const adaKoor = t.lat != null && t.lon != null;
  const koordinat = adaKoor ? `${t.lat!.toFixed(5)}, ${t.lon!.toFixed(5)}` : "-";
  const gmaps = adaKoor ? `https://maps.google.com/?q=${t.lat!.toFixed(5)},${t.lon!.toFixed(5)}` : null;
  const baris = [
    `Halo ${penerima.nama},`,
    `Penugasan TABAT Pra-1 Agustus:`,
    `• Blok #${t.block_id} · ${t.kab ?? "-"}`,
    `• Tugas: ${t.jenisLabel} (standar TMAT <= 40 cm & cek sekat kanal)`,
    ...(t.pemangku ? [`• Kewenangan: ${t.pemangku}`] : []),
    `• Tenggat aman: ${fmtTanggal(t.tenggat)}`,
    `• Koordinat: ${koordinat}`,
    ...(gmaps ? [`• Navigasi GPS: ${gmaps}`] : []),
    `• Formulir HP (bisa luring): ${root}/lapangan?blok=${t.block_id}`,
    `• Kartu Lokasi: ${root}/blok/${t.block_id}`,
  ];
  return `https://wa.me/${penerima.wa.replace(/\D/g, "")}?text=${encodeURIComponent(baris.join("\n"))}`;
}

export function buildWaBatchLink(
  penerima: { nama: string; wa: string },
  daftar: { block_id: number; kab: string | null; tenggat: string }[],
  baseUrl: string,
): string {
  const root = baseUrl.replace(/\/$/, "");
  const contoh = daftar.slice(0, 8).map((d) => `- Blok #${d.block_id} (${d.kab ?? "-"}, tenggat ${fmtTanggal(d.tenggat)})`);
  const sisa = daftar.length > 8 ? [`...dan ${daftar.length - 8} blok lainnya.`] : [];
  const teks = [
    `Halo ${penerima.nama},`,
    `${daftar.length} tugas pemeriksaan gambut pra-1 Agustus telah disetujui di TABAT:`,
    ...contoh,
    ...sisa,
    `Buka daftar tugas luring di ponsel: ${root}/lapangan`,
  ].join("\n");
  return `https://wa.me/${penerima.wa.replace(/\D/g, "")}?text=${encodeURIComponent(teks)}`;
}
