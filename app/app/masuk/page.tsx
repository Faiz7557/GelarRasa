import { Wordmark } from "@/components/shell/Wordmark";
import { DemoRibbon } from "@/components/ui/DemoRibbon";
import { Card } from "@/components/ui/Card";
import { IndonesiaInset } from "@/components/map/IndonesiaInset";
import { TAGLINE } from "@/lib/copy";
import { MasukForm } from "./MasukForm";

export default async function Masuk() {
  return (
    <>
      <DemoRibbon />
      <main className="relative flex min-h-[calc(100vh-30px)] items-center overflow-hidden px-4 py-8">
        <IndonesiaInset besar className="pointer-events-none absolute left-0 top-4 -ml-[100px] w-[600px] max-w-none opacity-60 sm:top-1/2 sm:-ml-[190px] sm:w-[1100px] sm:-translate-y-1/2" />
        <Card className="relative z-10 mx-auto w-full max-w-2xl p-6 sm:p-8">
          <Wordmark href="/" />
          <h1 className="mt-5 font-display text-[26px] font-bold leading-[32px] underline decoration-sorot decoration-[3px] underline-offset-8 sm:text-[30px]">
            Sinergi Stakeholder TABAT
          </h1>
          <p className="mt-2 text-[15px] text-ink-2">
            {TAGLINE} Pilih peran untuk menjelajahi alur kerja dari penetapan prioritas hingga verifikasi bukti lapangan.
          </p>
          <div className="mt-5">
            <MasukForm />
          </div>
          <p className="mt-5 text-[12px] leading-[18px] text-ink-3">
            Seluruh akun di atas adalah persona simulasi untuk demonstrasi alur kerja (menjawab celah kewenangan pasca-berakhirnya BRGM).
          </p>
        </Card>
      </main>
    </>
  );
}
