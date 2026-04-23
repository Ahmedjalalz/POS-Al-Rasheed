import { cn } from "@/lib/utils";
import type { Category } from "@/data/mock";

const styles: Record<Category, string> = {
  Dairy: "bg-sky-500/15 text-sky-300 ring-sky-500/30",
  Bakery: "bg-amber-500/15 text-amber-300 ring-amber-500/30",
  Fruits: "bg-rose-500/15 text-rose-300 ring-rose-500/30",
  Meat: "bg-red-500/15 text-red-300 ring-red-500/30",
  Grains: "bg-yellow-500/15 text-yellow-300 ring-yellow-500/30",
  Oils: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
};

export const CategoryPill = ({ category, className }: { category: Category; className?: string }) => (
  <span
    className={cn(
      "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
      styles[category],
      className,
    )}
  >
    {category}
  </span>
);