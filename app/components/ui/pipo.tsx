// Latar gradien "Pipo" (21st.dev Gradient Builder), warna diganti token TABAT dari globals.css.
// Satu <div> tanpa dependensi; posisi ditentukan lewat className (mis. "fixed inset-0 -z-10").
const blob = (color: string, x: string, y: string, r: number) =>
  `radial-gradient(circle at ${x} ${y}, ${color} 0%, color-mix(in srgb, ${color} 84%, transparent) ${r * 0.25}%, color-mix(in srgb, ${color} 50%, transparent) ${r * 0.5}%, color-mix(in srgb, ${color} 16%, transparent) ${r * 0.75}%, transparent ${r}%)`;

const NOISE =
  "url(\"data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.305'/></svg>\")";

export function GradientBackground({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={className} style={{ overflow: "hidden", containerType: "size", pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          inset: "-16cqmin",
          filter: "blur(8cqmin)",
          backgroundColor: "var(--ground)",
          backgroundImage: [
            NOISE,
            blob("var(--sorot)", "68.1%", "46.03%", 41.1), // Caramel
            blob("var(--tipe-1)", "25.17%", "75.99%", 44.6), // abu-biru sejuk
            blob("var(--panel)", "53.11%", "12.71%", 66.65), // sorot terang
          ].join(", "),
          backgroundSize: "120px 120px, auto, auto, auto",
          backgroundBlendMode: "overlay, normal, normal, normal",
        }}
      />
      <svg aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.305, mixBlendMode: "overlay" }}>
        <filter id="grain-pipo">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain-pipo)" />
      </svg>
    </div>
  );
}
