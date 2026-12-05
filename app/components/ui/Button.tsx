import { cn } from "@/lib/cn";

export type ButtonVarian = "primer" | "aksen" | "sekunder" | "ghost";
export type ButtonUkuran = "md" | "lg";

const VARIAN: Record<ButtonVarian, string> = {
  primer: "bg-aksen text-panel shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_8px_16px_-10px_var(--aksen)] hover:brightness-105",
  aksen: "bg-aksen text-panel shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_8px_16px_-10px_var(--aksen)] hover:brightness-105",
  sekunder: "kaca text-ink hover:bg-panel",
  ghost: "text-ink-2 hover:bg-panel/60 hover:text-ink",
};
const UKURAN: Record<ButtonUkuran, string> = { md: "h-10 px-4 text-[14px]", lg: "h-14 px-6 text-[16px] font-semibold" };

export function Button({
  varian = "sekunder",
  ukuran = "md",
  className,
  type = "button",
  ...p
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { varian?: ButtonVarian; ukuran?: ButtonUkuran }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-control font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        VARIAN[varian],
        UKURAN[ukuran],
        className,
      )}
      {...p}
    />
  );
}
