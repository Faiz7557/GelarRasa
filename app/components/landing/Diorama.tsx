"use client";

import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import { Camera, Check, ClipboardCheck, Droplets, Eye, Flame, Search, Users } from "lucide-react";

/**
 * Diorama 3D blok gambut (CSS 3D, tanpa WebGL). Pilih langkah T·A·B·A·T: elemen yang relevan terangkat dari papan.
 * Bidang 400×280 px, sumbu z ke atas. Catatan: opacity/filter/overflow memipihkan 3D, jadi tidak dipakai di rantai preserve-3d.
 */

const EASE = [0.23, 1, 0.32, 1] as const;
const PEGAS = { type: "spring", stiffness: 260, damping: 24, mass: 0.7 } as const;
const RX = 58; // kemiringan dasar
const RZ = 40; // putaran dasar: sudut tenggara paling dekat ke penonton
const P3 = { transformStyle: "preserve-3d" } as CSSProperties;

const LANGKAH = [
  { judul: "Telusuri", isi: "Blok yang berulang terbakar 2015–2024 ditandai dari riwayat titik panas.", Ikon: Search },
  { judul: "Amati", isi: "Pipa pantau di lapangan: muka air lebih dalam dari 40 cm berarti gambut kering.", Ikon: Eye },
  { judul: "Bagi tugas", isi: "Setiap blok prioritas punya regu dan tenggat sebelum 1 Agustus.", Ikon: Users },
  { judul: "Aksi", isi: "Sekat kanal ditutup, kanal terisi, muka air naik membasahi gambut.", Ikon: Droplets },
  { judul: "Tuntaskan", isi: "Foto bukti diverifikasi; blok kembali lembap dan riwayatnya tercatat.", Ikon: ClipboardCheck },
];
const HURUF = ["T", "A", "B", "A", "T"];

/* Petak blok di atas papan: 5 kolom × 2 baris di utara kanal, 5 × 2 di selatan. */
const KOL = [14, 90, 166, 242, 318];
const BARIS = [14, 70, 162, 218];
const P1 = new Set(["1-1", "1-2", "2-2", "2-3"]); // baris-kolom blok prioritas
const POHON = [
  [40, 34], [118, 22], [270, 40], [350, 88], [30, 238], [200, 244], [352, 232], [120, 182],
];
const SEKAT = [96, 208, 300];
const REGU = [
  { x: 128, y: 95, nama: "Regu A" },
  { x: 204, y: 95, nama: "Regu B" },
  { x: 280, y: 187, nama: "Regu C" },
];

type Sudut = { bx: MotionValue<number>; bz: MotionValue<number> };
const SudutCtx = createContext<Sudut | null>(null);

/** Papan nama yang selalu menghadap penonton (membatalkan putaran adegan). Jangkar: titik bawah-tengah. */
function Papan({ x, y, z, children }: { x: number; y: number; z: number; children: ReactNode }) {
  const s = useContext(SudutCtx)!;
  const t = useMotionTemplate`translateZ(${z}px) rotateZ(${s.bz}deg) rotateX(${s.bx}deg)`;
  return (
    <motion.div className="absolute size-0" style={{ left: x, top: y, transform: t, ...P3 }}>
      <div className="absolute bottom-0 left-0 -translate-x-1/2">{children}</div>
    </motion.div>
  );
}

/** Balok: atas, sisi selatan, sisi timur. Isi sisi: atas = permukaan. */
function Balok({
  x, y, w, d, h, z = 0, atas, selatan, timur, isiAtas, isiSelatan, isiTimur,
}: {
  x: number; y: number; w: number; d: number; h: number; z?: number;
  atas: string; selatan: string; timur: string;
  isiAtas?: ReactNode; isiSelatan?: ReactNode; isiTimur?: ReactNode;
}) {
  return (
    <motion.div className="absolute" style={{ left: x, top: y, width: w, height: d, ...P3 }} initial={false} animate={{ z }} transition={PEGAS}>
      <div className="absolute inset-0 rounded-[3px]" style={{ background: atas, transform: `translateZ(${h}px)`, ...P3 }}>
        {isiAtas}
      </div>
      <div className="absolute left-0 w-full origin-bottom" style={{ top: d - h, height: h, background: selatan, transform: "rotateX(-90deg)" }}>
        {isiSelatan}
      </div>
      <div className="absolute top-0 h-full origin-right" style={{ left: w - h, width: h, background: timur, transform: "rotateY(90deg)" }}>
        {isiTimur}
      </div>
    </motion.div>
  );
}

/** Lapisan air di dinding penampang; `arah` = sisi permukaan (atas untuk selatan, kiri untuk timur). */
function AirDinding({ basah, arah }: { basah: boolean; arah: "selatan" | "timur" }) {
  const v = arah === "selatan";
  return (
    <motion.div
      className={`absolute ${v ? "inset-x-0 bottom-0 border-t" : "inset-y-0 right-0 border-l"} border-[#bfe0ef]/80`}
      style={{ background: `linear-gradient(${v ? "180deg" : "90deg"}, rgb(47 94 122 / 0.75), rgb(31 66 87 / 0.95))` }}
      initial={false}
      animate={v ? { height: basah ? "70%" : "28%" } : { width: basah ? "70%" : "28%" }}
      transition={{ duration: 0.9, ease: EASE }}
    />
  );
}

const DINDING_S = "repeating-linear-gradient(180deg, transparent 0 9px, rgb(200 167 125 / 0.18) 9px 10px), linear-gradient(180deg, #6b4e30, #3a2818)";
const DINDING_T = "repeating-linear-gradient(90deg, transparent 0 9px, rgb(200 167 125 / 0.18) 9px 10px), linear-gradient(90deg, #5a4128, #2f2014)";

function Chip({ nada = "terang", children }: { nada?: "terang" | "panas" | "air" | "siap"; children: ReactNode }) {
  const warna = {
    terang: "bg-panel/95 text-ink",
    panas: "bg-telat text-panel",
    air: "bg-air-aman text-panel",
    siap: "bg-siap text-panel",
  }[nada];
  return (
    <span className={`flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-semibold shadow-[0_8px_18px_-8px_rgb(44_35_24/0.6)] ${warna}`}>
      {children}
    </span>
  );
}

function Adegan({ langkah }: { langkah: number }) {
  const basah = langkah >= 3;
  const tuntas = langkah === 4;
  const panas = langkah <= 2;
  return (
    <Balok
      x={0} y={0} w={400} d={280} h={56}
      atas="linear-gradient(135deg, #7d7a4c, #6e6440 55%, #645a3a)"
      selatan={DINDING_S}
      timur={DINDING_T}
      isiSelatan={<AirDinding basah={basah} arah="selatan" />}
      isiTimur={<AirDinding basah={basah} arah="timur" />}
      isiAtas={
        <>
          {BARIS.map((by, r) =>
            KOL.map((bx, c) => {
              const p1 = P1.has(`${r}-${c}`);
              const warna = p1 ? (tuntas ? "#5d8a52" : "#3b2a1d") : (r + c) % 2 ? "#86804f" : "#7a7548";
              return (
                <motion.div
                  key={`${r}-${c}`}
                  className="absolute rounded-[4px]"
                  style={{
                    left: bx, top: by, width: 68, height: 48,
                    backgroundImage: p1 && !tuntas ? "radial-gradient(circle at 30% 40%, rgb(212 148 58 / 0.35), transparent 40%), radial-gradient(circle at 70% 70%, rgb(168 67 42 / 0.4), transparent 35%)" : undefined,
                    boxShadow: p1 && langkah === 0 ? "0 0 0 2px #d4943a, 0 0 24px 4px rgb(212 148 58 / 0.55)" : "inset 0 0 0 1px rgb(255 255 255 / 0.08)",
                  }}
                  initial={false}
                  animate={{ backgroundColor: warna }}
                  transition={{ duration: 0.8, ease: EASE }}
                />
              );
            }),
          )}
          {/* Kanal */}
          <motion.div
            className="absolute inset-x-0 border-y border-[#4a3a22]"
            style={{ top: 124, height: 30 }}
            initial={false}
            animate={{ background: basah ? "linear-gradient(180deg, #3f7fa3, #2f5e7a)" : "linear-gradient(180deg, #6f6a52, #5a5640)" }}
            transition={{ duration: 0.9, ease: EASE }}
          />
          {/* Semak */}
          {POHON.map(([px, py], i) => (
            <Balok key={i} x={px} y={py} w={12} d={12} h={10 + (i % 3) * 4} atas="#4f7a45" selatan="#3d5f36" timur="#33502e" />
          ))}
          {/* Sekat kanal */}
          {SEKAT.map((sx) => (
            <Balok
              key={sx} x={sx} y={118} w={14} d={42}
              h={langkah >= 3 ? 16 : 5}
              z={langkah === 3 ? 10 : 0}
              atas={langkah >= 3 ? "#d4943a" : "#8f8a78"}
              selatan={langkah >= 3 ? "#a8702a" : "#6f6a5c"}
              timur={langkah >= 3 ? "#8c5d22" : "#5d594c"}
            />
          ))}
          {/* Pipa pantau */}
          <Balok x={354} y={170} w={8} d={8} h={langkah === 1 ? 64 : 34} atas="#e9dcc6" selatan="#cdbfa8" timur="#a99a82" />

          {/* Titik panas */}
          {[...P1].map((k, i) => {
            const [r, c] = k.split("-").map(Number);
            return (
              <Papan key={k} x={KOL[c] + 34} y={BARIS[r] + 26} z={langkah === 0 ? 26 : 4}>
                <AnimatePresence>
                  {panas && (
                    <motion.span
                      className="relative grid size-6 place-items-center rounded-full bg-telat text-panel shadow-[0_0_18px_4px_rgb(168_67_42/0.55)]"
                      initial={{ scale: 0 }}
                      animate={{ scale: langkah === 0 ? 1 : 0.6 }}
                      exit={{ scale: 0 }}
                      transition={{ ...PEGAS, delay: i * 0.05 }}
                    >
                      <span className="absolute inset-0 animate-ping rounded-full bg-telat/50 motion-reduce:hidden" />
                      <Flame size={13} strokeWidth={2.2} aria-hidden />
                    </motion.span>
                  )}
                </AnimatePresence>
              </Papan>
            );
          })}

          {/* Label per langkah */}
          <AnimatePresence>
            {langkah === 0 && (
              <Papan key="p1" x={200} y={60} z={64}>
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE }}>
                  <Chip nada="panas"><Flame size={13} aria-hidden /> Blok P1 · terbakar berulang</Chip>
                </motion.div>
              </Papan>
            )}
            {(langkah === 1 || tuntas) && (
              <Papan key={`tmat-${basah}`} x={358} y={174} z={langkah === 1 ? 72 : 42}>
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE }}>
                  <Chip nada={basah ? "air" : "panas"}>
                    <Droplets size={13} aria-hidden /> {basah ? "Muka air ≤ 40 cm · lembap" : "Muka air > 40 cm · kering"}
                  </Chip>
                </motion.div>
              </Papan>
            )}
            {langkah === 2 &&
              REGU.map((r, i) => (
                <Papan key={r.nama} x={r.x} y={r.y} z={30}>
                  <motion.div initial={{ opacity: 0, y: 14, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ ...PEGAS, delay: i * 0.08 }} className="flex flex-col items-center">
                    <Chip><Users size={13} aria-hidden /> {r.nama}</Chip>
                    <span className="h-4 w-px bg-ink/70" />
                    <span className="size-2 rounded-full bg-ink" />
                  </motion.div>
                </Papan>
              ))}
            {langkah === 3 && (
              <Papan key="sekat" x={208} y={118} z={46}>
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE, delay: 0.2 }}>
                  <Chip nada="air"><Droplets size={13} aria-hidden /> Sekat kanal ditutup</Chip>
                </motion.div>
              </Papan>
            )}
            {tuntas && (
              <Papan key="bukti" x={182} y={70} z={54}>
                <motion.div initial={{ opacity: 0, y: 12, scale: 0.85 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={PEGAS} className="flex items-center gap-1.5">
                  <span className="grid size-9 place-items-center rounded-[10px] bg-panel text-ink shadow-[0_8px_18px_-8px_rgb(44_35_24/0.6)]">
                    <Camera size={16} aria-hidden />
                  </span>
                  <Chip nada="siap"><Check size={13} strokeWidth={3} aria-hidden /> Bukti terverifikasi</Chip>
                </motion.div>
              </Papan>
            )}
          </AnimatePresence>
        </>
      }
    />
  );
}

const DURASI = 4.5; // detik per langkah saat berputar otomatis

export function Diorama() {
  const diam = useReducedMotion();
  const [langkah, setLangkah] = useState(0);
  const [otomatis, setOtomatis] = useState(true);
  const putar = otomatis && !diam;

  // Sudut adegan: pegas mengikuti penunjuk (desktop) atau ayunan pelan (sentuh).
  const tx = useMotionValue(RX);
  const tz = useMotionValue(RZ);
  const rx = useSpring(tx, { stiffness: 80, damping: 18 });
  const rz = useSpring(tz, { stiffness: 80, damping: 18 });
  const bx = useTransform(rx, (v) => -v);
  const bz = useTransform(rz, (v) => -v);
  const sudut = useMotionTemplate`rotateX(${rx}deg) rotateZ(${rz}deg)`;

  useEffect(() => {
    if (diam || window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const a = animate(tz, [RZ - 7, RZ + 7], { duration: 6, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" });
    return () => a.stop();
  }, [diam, tz]);

  const gerak = (e: React.PointerEvent<HTMLDivElement>) => {
    if (diam || e.pointerType !== "mouse") return;
    const b = e.currentTarget.getBoundingClientRect();
    tx.set(RX - ((e.clientY - b.top) / b.height - 0.5) * 16);
    tz.set(RZ + ((e.clientX - b.left) / b.width - 0.5) * 28);
  };
  const pulih = () => {
    tx.set(RX);
    tz.set(RZ);
  };

  const pilih = (i: number) => {
    setOtomatis(false);
    setLangkah(i);
  };
  const tombolPanah = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const d = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (!d) return;
    e.preventDefault();
    const n = (langkah + d + 5) % 5;
    pilih(n);
    (e.currentTarget.children[n] as HTMLElement | undefined)?.focus();
  };

  const L = LANGKAH[langkah];

  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <div
        role="radiogroup"
        aria-label="Langkah TABAT"
        onKeyDown={tombolPanah}
        className="kaca flex gap-1 overflow-x-auto rounded-[16px] p-1 [scrollbar-width:none]"
      >
        {LANGKAH.map((s, i) => {
          const on = i === langkah;
          return (
            <button
              key={s.judul}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              onClick={() => pilih(i)}
              className={`tekan relative flex min-h-11 flex-1 shrink-0 items-center justify-center gap-1.5 rounded-[12px] px-3 text-[13px] font-semibold ${on ? "text-panel" : "text-ink-2 hover:text-ink"}`}
            >
              {on && <motion.span layoutId="dio-pil" transition={{ type: "spring", stiffness: 380, damping: 32 }} className="absolute inset-0 rounded-[12px] bg-ink" />}
              <span className={`relative font-display text-[15px] font-extrabold ${on ? "text-sorot" : "text-aksen"}`}>{HURUF[i]}</span>
              <span className="relative whitespace-nowrap">{s.judul}</span>
              {on && putar && (
                <motion.span
                  key={`bar-${langkah}`}
                  className="absolute inset-x-3 bottom-1 h-0.5 origin-left rounded-full bg-sorot"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: DURASI, ease: "linear" }}
                  onAnimationComplete={() => setLangkah((v) => (v + 1) % 5)}
                />
              )}
            </button>
          );
        })}
      </div>

      <motion.div
        onPointerMove={gerak}
        onPointerLeave={pulih}
        className="relative h-[300px] sm:h-[400px] xl:h-[440px]"
        style={{ perspective: 1400 }}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.35, ease: EASE }}
        aria-hidden
      >
        <div className="pointer-events-none absolute left-1/2 top-[58%] h-24 w-[78%] -translate-x-1/2 rounded-[50%] bg-ink/25 blur-2xl" />
        <div className="absolute left-1/2 top-[44%] size-0 scale-[0.66] min-[400px]:scale-[0.74] sm:scale-100 xl:scale-[1.12]" style={P3}>
          <SudutCtx.Provider value={{ bx, bz }}>
            <motion.div className="absolute" style={{ left: -200, top: -140, width: 400, height: 280, transform: sudut, ...P3 }}>
              <Adegan langkah={langkah} />
            </motion.div>
          </SudutCtx.Provider>
        </div>
      </motion.div>

      <div className="kaca flex min-h-[86px] items-start gap-3 rounded-card p-4" aria-live="polite">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-panel">
          <L.Ikon size={20} strokeWidth={1.75} aria-hidden />
        </span>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={langkah} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.22, ease: EASE }}>
            <p className="font-display text-[17px] font-bold leading-6">
              <span className="font-mono text-[12px] font-medium text-ink-3">0{langkah + 1} · </span>
              {L.judul}
            </p>
            <p className="text-[14px] leading-[21px] text-ink-2">{L.isi}</p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
