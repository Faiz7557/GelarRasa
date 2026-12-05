/** Template dirender ulang tiap pindah halaman: konten masuk halus (lihat .anim-masuk di globals.css). */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="anim-masuk">{children}</div>;
}
