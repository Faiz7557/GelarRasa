"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { animate, motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowRight, ClipboardCheck, Droplets, Eye, Map, Search, Users } from "lucide-react";
import { Wordmark } from "@/components/shell/Wordmark";
import { IndonesiaInset } from "@/components/map/IndonesiaInset";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { TAGLINE, hariMenujuTenggat } from "@/lib/copy";
import { PERSONA_LIST } from "@/lib/people";

type Angka = { aguOkt: number; p1: number; hotspotBlok: number; hotspotLuas: number; kab: number };

const EASE = [0.23, 1, 0.32, 1] as const;
/** Tandai sudah lewat beranda agar "/" langsung ke dasbor berikutnya (lihat proxy.ts). */
const tandai = () => {
  document.cookie = "tabat_beranda=1; path=/; max-age=31536000; samesite=lax";
};

const fmt = (n: number, d: number) => n.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });

/** Angka naik dari 0 saat pertama terlihat. */
function Hitung({ ke, desimal = 0, akhiran = "" }: { ke: number; desimal?: number; akhiran?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  // Margin atas besar: angka yang sudah tergulir lewat (lompat cepat) tetap terpicu, tidak tertahan di 0.
  const terlihat = useInView(ref, { once: true, margin: "10000px 0px -10% 0px" });
  const diam = useReducedMotion();
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!terlihat) return;
    const c = animate(0, ke, { duration: diam ? 0 : 1.4, ease: EASE, onUpdate: setV });
    return () => c.stop();
  }, [terlihat, ke, diam]);
  return (
    <span ref={ref} className="tabular-nums">
      {fmt(v, desimal)}
      {akhiran}
    </span>
  );
}

/** Sekali saja; margin atas besar agar bagian yang terlompati (gulir cepat) tidak tertahan transparan. */
const VP = { once: true, margin: "10000px 0px -10% 0px" } as const;

const muncul = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};

/* ---------------- Penampang gambut interaktif ---------------- */
const Y_ATAS = 60;
const SKALA = 160 / 120; // 160 px SVG = 120 cm
const yDari = (cm: number) => Y_ATAS + cm * SKALA;

function Penampang() {
  const [tmat, setTmat] = useState(70); // cm di bawah permukaan
  const basah = tmat <= 40;
  const yAir = yDari(tmat);
  const pegas = { type: "spring", duration: 0.5, bounce: 0.15 } as const;
  return (
    <div className="kaca overflow-hidden rounded-card p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-[20px] font-bold leading-7 tracking-[-0.01em]">Geser muka air gambut</h3>
        <span
          aria-live="polite"
          className={`rounded-full px-3 py-0.5 text-[13px] font-semibold transition-colors duration-300 ${basah ? "bg-siap-soft text-siap-ink" : "bg-telat-soft text-telat-ink"}`}
        >
          {basah ? "Lembap · sulit tersulut" : "Kering · mudah tersulut"}
        </span>
      </div>
      <svg viewBox="0 0 400 240" className="mt-3 w-full" role="img" aria-label={`Penampang gambut, muka air ${tmat} cm di bawah permukaan`}>
        <defs>
          <linearGradient id="lp-gambut" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7a5a3a" />
            <stop offset="1" stopColor="#3e2c1c" />
          </linearGradient>
          <linearGradient id="lp-air" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2f5e7a" stopOpacity="0.8" />
            <stop offset="1" stopColor="#1f4257" stopOpacity="0.95" />
          </linearGradient>
          <clipPath id="lp-tanah">
            <path d="M0 60 Q 50 52 100 60 T 200 58 T 300 62 T 400 58 V240 H0Z" />
          </clipPath>
        </defs>
        {[30, 90, 150, 230, 300, 360].map((x, i) => (
          <motion.g key={x} initial={false} animate={{ y: basah ? 0 : 5, opacity: basah ? 1 : 0.6 }} transition={{ duration: 0.5, ease: EASE }}>
            <path d={`M${x} 60 v-${22 + (i % 3) * 8}`} stroke={basah ? "#3f6b3a" : "#9a6418"} strokeWidth="3" strokeLinecap="round" style={{ transition: "stroke 400ms" }} />
            <circle cx={x} cy={38 - (i % 3) * 8} r={9 + (i % 2) * 3} fill={basah ? "#5d8a52" : "#c08a4a"} style={{ transition: "fill 400ms" }} />
          </motion.g>
        ))}
        <g clipPath="url(#lp-tanah)">
          <rect width="400" height="240" fill="url(#lp-gambut)" />
          {Array.from({ length: 14 }, (_, i) => (
            <path key={i} d={`M${(i * 31) % 400} ${80 + ((i * 47) % 140)} q 12 -4 24 0`} stroke="#c8a77d" strokeOpacity="0.35" strokeWidth="2" fill="none" />
          ))}
          <motion.rect width="400" height="240" fill="url(#lp-air)" initial={false} animate={{ y: yAir }} transition={pegas} />
          <motion.path d="M0 0 q 25 -5 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0" stroke="#bfe0ef" strokeWidth="2" fill="none" initial={false} animate={{ y: yAir }} transition={pegas} />
        </g>
        <line x1="0" x2="400" y1={yDari(40)} y2={yDari(40)} stroke="#f6e3c3" strokeDasharray="6 5" strokeWidth="1.5" />
        <text x="394" y={yDari(40) - 6} textAnchor="end" fill="#f6e3c3" fontSize="12" fontWeight="600">
          batas 40 cm
        </text>
        <text x="8" y={Math.min(232, yAir + 18)} fill="#e3f1f8" fontSize="13" fontWeight="700">
          air −{tmat} cm
        </text>
      </svg>
      <label className="mt-2 block">
        <span className="sr-only">Kedalaman muka air dari permukaan gambut (cm)</span>
        <input
          type="range"
          min={0}
          max={110}
          value={tmat}
          onChange={(e) => setTmat(Number(e.target.value))}
          className="h-11 w-full cursor-grab accent-[var(--air-aman)] active:cursor-grabbing"
        />
      </label>
      <p className="text-[14px] leading-[22px] text-ink-2">
        Bila muka air lebih dalam dari <strong className="text-ink">40 cm</strong>, lapisan atas gambut mengering dan mudah tersulut. Sekat kanal (tabat) menahan air agar gambut tetap basah.
      </p>
    </div>
  );
}

/* ---------------- Langkah TABAT ---------------- */
const LANGKAH = [
  { huruf: "T", judul: "Telusuri", isi: "Temukan blok gambut yang berulang kali terbakar di musim kering sebelumnya.", Ikon: Search },
  { huruf: "A", judul: "Amati", isi: "Ukur muka air dan cek kondisi sekat kanal di lapangan.", Ikon: Eye },
  { huruf: "B", judul: "Bagi tugas", isi: "Serahkan blok ke regu, lengkap dengan tenggat sebelum Agustus.", Ikon: Users },
  { huruf: "A", judul: "Aksi", isi: "Basahi gambut: perbaiki sekat, isi kanal, catat dengan foto.", Ikon: Droplets },
  { huruf: "T", judul: "Tuntaskan", isi: "Bukti diverifikasi, riwayat tersimpan, siap diperiksa ulang.", Ikon: ClipboardCheck },
];

function Langkah() {
  return (
    <motion.ol
      className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0"
      initial="hidden"
      whileInView="show"
      viewport={VP}
      variants={{ show: { transition: { staggerChildren: 0.07 } } }}
    >
      {LANGKAH.map(({ huruf, judul, isi, Ikon }, i) => (
        <motion.li key={judul} variants={muncul} whileHover={{ y: -4 }} className="kaca relative w-[78%] shrink-0 snap-center overflow-hidden rounded-card p-5 sm:w-auto">
          <span aria-hidden className="pointer-events-none absolute -right-2 -top-6 font-display text-[110px] font-extrabold leading-none text-sorot/25">
            {huruf}
          </span>
          <span className="relative grid size-10 place-items-center rounded-full bg-ink text-panel">
            <Ikon size={20} strokeWidth={1.75} aria-hidden />
          </span>
          <p className="relative mt-4 font-mono text-[12px] text-ink-3">0{i + 1}</p>
          <h3 className="relative font-display text-[20px] font-bold leading-7">{judul}</h3>
          <p className="relative mt-1 text-[14px] leading-[22px] text-ink-2">{isi}</p>
        </motion.li>
      ))}
    </motion.ol>
  );
}

const H2 = "font-display text-[30px] font-bold leading-[1.1] tracking-[-0.02em] sm:text-[40px]";

/* ---------------- Halaman ---------------- */
export function Landing({ angka }: { angka: Angka }) {
  const hari = hariMenujuTenggat();
  const kata = TAGLINE.split(" ");
  const diam = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const petaY = useTransform(scrollYProgress, [0, 1], [0, diam ? 0 : 120]);
  const petaO = useTransform(scrollYProgress, [0, 1], [0.75, 0.1]);

  const STAT = [
    { nilai: <Hitung ke={angka.aguOkt} desimal={1} akhiran="%" />, label: "luas terbakar jatuh di Agustus–Oktober (Kalsel + Kalteng, 2015–2024)" },
    { nilai: <Hitung ke={angka.hotspotBlok} desimal={1} akhiran="%" />, label: `blok saja memuat ${fmt(angka.hotspotLuas, 1)}% luas yang terbakar berulang` },
    { nilai: <Hitung ke={angka.p1} />, label: "blok prioritas P1 untuk dibasahi lebih dulu" },
    { nilai: <Hitung ke={angka.kab} />, label: "kabupaten fokus di jendela studi" },
  ];

  return (
    <div className="relative overflow-x-clip">
      <header className="sticky top-0 z-30 px-3 pt-3">
        <div className="kaca mx-auto flex max-w-6xl items-center justify-between rounded-[22px] px-4 py-2.5 backdrop-blur-xl">
          <Wordmark href={null} />
          <Link href="/" onClick={tandai} className="tekan inline-flex min-h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-[14px] font-semibold text-panel hover:bg-ink/90">
            Buka dasbor <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
      </header>

      <main>
        {/* HERO */}
        <section ref={heroRef} className="relative mx-auto flex min-h-[calc(100svh-72px)] max-w-6xl flex-col justify-center px-5 pb-24 pt-8 sm:px-8">
          <motion.div style={{ y: petaY, opacity: petaO }} className="pointer-events-none absolute inset-x-0 top-6 -z-10 flex justify-center text-ink" aria-hidden>
            <IndonesiaInset besar className="w-[720px] max-w-none sm:w-[1100px]" />
          </motion.div>
          <div aria-hidden className="pointer-events-none absolute left-[62%] top-[34%] -z-10">
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="absolute block size-40 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-sorot/50"
                initial={{ scale: 0.4, opacity: 0 }}
                animate={diam ? { opacity: 0 } : { scale: [0.4, 2.6], opacity: [0.6, 0] }}
                transition={{ duration: 4, repeat: Infinity, delay: i * 1.33, ease: "easeOut" }}
              />
            ))}
          </div>

          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="kaca inline-flex w-fit flex-wrap items-center gap-2 rounded-full px-3 py-1 text-[13px] font-medium text-ink-2"
          >
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-aksen/70 motion-reduce:hidden" />
              <span className="relative inline-flex size-2 rounded-full bg-aksen" />
            </span>
            {hari} hari menuju 1 Agustus <DemoBadge />
          </motion.p>

          <h1 className="mt-5 max-w-[13ch] font-display text-[46px] font-extrabold leading-[1.02] tracking-[-0.03em] sm:text-[78px]">
            {kata.map((k, i) => (
              <motion.span
                key={i}
                className="mr-[0.22em] inline-block"
                initial={{ opacity: 0, y: "0.45em", filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.6, delay: 0.15 + i * 0.07, ease: EASE }}
              >
                {/Agustus/.test(k) ? <span className="text-aksen">{k}</span> : k}
              </motion.span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.7, ease: EASE }}
            className="mt-5 max-w-[46ch] text-[17px] leading-[27px] text-ink-2 sm:text-[19px] sm:leading-[30px]"
          >
            TABAT membantu koordinator, regu, pengelola lahan, dan kampus menelusuri blok gambut yang berulang terbakar, lalu membasahinya sebelum musim kering.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.85, ease: EASE }} className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/"
              onClick={tandai}
              className="tekan group inline-flex min-h-12 items-center gap-2 rounded-full bg-aksen px-6 text-[16px] font-semibold text-panel shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_10px_24px_-10px_rgb(168_67_42/0.7)] hover:brightness-110"
            >
              Mulai jelajah <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden />
            </Link>
            <Link href="/peta" onClick={tandai} className="tekan kaca inline-flex min-h-12 items-center gap-2 rounded-full px-6 text-[16px] font-semibold text-ink hover:bg-panel">
              <Map size={18} aria-hidden /> Lihat peta riwayat
            </Link>
          </motion.div>

          <motion.div aria-hidden className="absolute bottom-6 left-1/2 hidden h-10 w-6 -translate-x-1/2 rounded-full border-2 border-ink/30 sm:block" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4 }}>
            <motion.span className="mx-auto mt-1.5 block size-1.5 rounded-full bg-ink/50" animate={diam ? {} : { y: [0, 14, 0] }} transition={{ duration: 1.6, repeat: Infinity }} />
          </motion.div>
        </section>

        {/* ANGKA */}
        <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
          <motion.h2 variants={muncul} initial="hidden" whileInView="show" viewport={VP} className={`max-w-[22ch] ${H2}`}>
            Api gambut tidak acak. Ia kembali ke tempat yang sama.
          </motion.h2>
          <motion.ul
            className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4"
            initial="hidden"
            whileInView="show"
            viewport={VP}
            variants={{ show: { transition: { staggerChildren: 0.08 } } }}
          >
            {STAT.map((s, i) => (
              <motion.li key={i} variants={muncul} className="kaca rounded-card p-4 sm:p-6">
                <p className="font-display text-[34px] font-extrabold leading-none tracking-[-0.02em] sm:text-[48px]">{s.nilai}</p>
                <p className="mt-2 text-[13px] leading-[19px] text-ink-2 sm:text-[15px] sm:leading-[22px]">{s.label}</p>
              </motion.li>
            ))}
          </motion.ul>
          <p className="mt-3 text-[12px] leading-[18px] text-ink-3">Dibaca dari basis data TABAT (riwayat titik panas & luas terbakar). Riwayat pengulangan, bukan peluang terbakar.</p>
        </section>

        {/* PENAMPANG */}
        <section className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-12 sm:px-8 lg:grid-cols-[1fr_1.2fr]">
          <motion.div variants={muncul} initial="hidden" whileInView="show" viewport={VP}>
            <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-aksen">Kunci pencegahan</p>
            <h2 className={`mt-2 ${H2}`}>Gambut basah tidak terbakar.</h2>
            <p className="mt-4 max-w-[44ch] text-[16px] leading-[26px] text-ink-2">
              Coba sendiri: geser muka air di penampang. Begitu air turun melewati batas, lapisan atas mengering dan menjadi bahan bakar. Tugasnya sederhana: menahan air sebelum Agustus.
            </p>
          </motion.div>
          <motion.div variants={muncul} initial="hidden" whileInView="show" viewport={VP}>
            <Penampang />
          </motion.div>
        </section>

        {/* LANGKAH */}
        <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
          <h2 className={H2}>
            Lima langkah <span className="text-aksen">T·A·B·A·T</span>
          </h2>
          <p className="mb-5 mt-2 text-[14px] text-ink-3 sm:hidden">Geser kartu ke samping →</p>
          <div className="sm:mt-8">
            <Langkah />
          </div>
        </section>

        {/* PERSONA */}
        <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
          <h2 className={H2}>Satu alat, empat peran</h2>
          <p className="mt-2 max-w-[50ch] text-[15px] leading-[24px] text-ink-2">Pilih sudut pandang untuk mencoba demo. Semua persona fiktif.</p>
          <motion.ul
            className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            initial="hidden"
            whileInView="show"
            viewport={VP}
            variants={{ show: { transition: { staggerChildren: 0.07 } } }}
          >
            {PERSONA_LIST.map((p) => (
              <motion.li key={p.id} variants={muncul}>
                <Link href="/masuk?pilih=1" onClick={tandai} className="tekan kaca group flex h-full items-start gap-3 rounded-card p-4 hover:bg-panel">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-sorot font-display text-[15px] font-bold text-ink">{p.inisial}</span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink">{p.peran}</span>
                    <span className="block text-[14px] leading-[20px] text-ink-2">{p.jabatan}</span>
                  </span>
                  <ArrowRight size={18} className="ml-auto mt-1 shrink-0 text-ink-3 transition-transform duration-200 group-hover:translate-x-1" aria-hidden />
                </Link>
              </motion.li>
            ))}
          </motion.ul>
        </section>

        {/* PENUTUP */}
        <section className="mx-auto max-w-6xl px-5 pb-32 pt-12 sm:px-8 sm:pb-20">
          <motion.div variants={muncul} initial="hidden" whileInView="show" viewport={VP} className="relative overflow-hidden rounded-[28px] bg-ink px-6 py-10 text-panel sm:px-12 sm:py-14">
            <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-sorot/30 blur-3xl" />
            <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-10 size-72 rounded-full bg-aksen/40 blur-3xl" />
            <h2 className="relative max-w-[18ch] font-display text-[32px] font-extrabold leading-[1.05] tracking-[-0.02em] sm:text-[48px]">
              {hari} hari lagi. Mulai dari blok yang paling sering kembali.
            </h2>
            <Link href="/" onClick={tandai} className="tekan relative mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-sorot px-6 text-[16px] font-semibold text-ink hover:brightness-105">
              Buka dasbor kesiapan <ArrowRight size={18} aria-hidden />
            </Link>
          </motion.div>
        </section>
      </main>

      {/* CTA lengket di HP */}
      <motion.div initial={{ y: 100 }} animate={{ y: 0 }} transition={{ delay: 1.2, type: "spring", duration: 0.6, bounce: 0.2 }} className="fixed inset-x-3 bottom-3 z-30 sm:hidden">
        <Link
          href="/"
          onClick={tandai}
          className="tekan flex min-h-14 items-center justify-between rounded-[22px] border border-white/30 bg-ink/90 pl-5 pr-2.5 text-[16px] font-semibold text-panel shadow-[0_16px_32px_-12px_rgb(44_35_24/0.6)] backdrop-blur-xl"
        >
          Mulai jelajah TABAT
          <span className="grid size-10 place-items-center rounded-full bg-sorot text-ink">
            <ArrowRight size={18} aria-hidden />
          </span>
        </Link>
      </motion.div>
    </div>
  );
}
