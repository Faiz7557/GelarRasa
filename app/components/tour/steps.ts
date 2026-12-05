export type LangkahTur = {
  kunci: string;
  /** Rute lengkap (pathname + query) tempat target langkah berada. */
  href: string;
  judul: string;
  isi: (el: Element | null) => string;
};

/** Story Tour lintas-halaman: Makro 33 Provinsi -> Triage Blok -> Simulator 40 cm -> Tugas & HP Luring -> Bukti. */
export const LANGKAH: LangkahTur[] = [
  {
    kunci: "hitung-mundur",
    href: "/",
    judul: "1 · Satu pertanyaan: siap sebelum 1 Agustus?",
    isi: (el) =>
      `${el?.getAttribute("aria-label") ?? "Hitung mundur menuju 1 Agustus"}. 95,5% luas terbakar jatuh pada Agustus–Oktober, jadi pemeriksaan harus tuntas sebelum kemarau.`,
  },
  {
    kunci: "urus-dulu",
    href: "/",
    judul: "2 · Urus ini dulu",
    isi: () => "Lima blok prioritas paling mendesak: terlambat, muka air di atas 40 cm, atau belum diperiksa. Klik satu baris untuk membuka Kartu Lokasi.",
  },
  {
    kunci: "klaster-nasional",
    href: "/peta?nasional=1",
    judul: "3 · Mengapa zoom-in ke Kalimantan?",
    isi: () => "Klaster 33 provinsi (Ward, k = 4) menempatkan seluruh Kalimantan dan Sumatera Selatan di klaster tekanan tertinggi saat kemarau ekstrem.",
  },
  {
    kunci: "tahun-scrubber",
    href: "/peta",
    judul: "4 · Api kembali ke tempat yang sama",
    isi: () => "Pilih 2019 ∩ 2023 untuk melihat blok yang berjejak pada dua kemarau ekstrem sekaligus. Peta dan daftar langsung tersaring.",
  },
  {
    kunci: "penampang",
    href: "/blok/50980",
    judul: "5 · Satu blok dari dekat",
    isi: () => "Muka air 61 cm, di bawah ambang 40 cm, dengan tabat rusak. Coba tombol Simulasi dirawat untuk melihat efek menabat terhadap muka air.",
  },
  {
    kunci: "papan-tugas",
    href: "/tugas",
    judul: "6 · Satu pemilik, satu tenggat, satu bukti",
    isi: () => "Setujui usulan satu per satu atau sekaligus, kirim ke WhatsApp, lalu buka Simulator HP di header untuk mencatat kunjungan luring.",
  },
  {
    kunci: "ketahanan",
    href: "/bukti",
    judul: "7 · Kenapa urutan ini bisa dipercaya?",
    isi: () => "Uji mundur 2023 dan 2019, rekonsiliasi 144.208 ha berulang, irisan antar-tahun, dan empat uji ketahanan QA satelit.",
  },
];
