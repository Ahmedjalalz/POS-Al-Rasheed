import { cn } from "@/lib/utils";
import type { Category } from "@/data/mock";

const presetStyles: Record<string, string> = {
  Dairy: "bg-sky-500/15 text-sky-300 ring-sky-500/30",
  Bakery: "bg-amber-500/15 text-amber-300 ring-amber-500/30",
  Fruits: "bg-rose-500/15 text-rose-300 ring-rose-500/30",
  Meat: "bg-red-500/15 text-red-300 ring-red-500/30",
  Grains: "bg-yellow-500/15 text-yellow-300 ring-yellow-500/30",
  Oils: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
};

const fallbackPalette = [
  "bg-primary/15 text-primary ring-primary/30",
  "bg-purple-500/15 text-purple-300 ring-purple-500/30",
  "bg-pink-500/15 text-pink-300 ring-pink-500/30",
  "bg-indigo-500/15 text-indigo-300 ring-indigo-500/30",
  "bg-orange-500/15 text-orange-300 ring-orange-500/30",
  "bg-lime-500/15 text-lime-300 ring-lime-500/30",
];

const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
};

const styleFor = (c: string) =>
  presetStyles[c] ?? fallbackPalette[hash(c) % fallbackPalette.length];

export const CategoryPill = ({ category, className }: { category: Category; className?: string }) => (
  <span
    className={cn(
      "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
      styleFor(category),
      className,
    )}
  >
    {category}
  </span>
);