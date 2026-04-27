import { Moon, Sun } from "lucide-react";
import { useInventoryStore } from "@/stores/inventoryStore";
import { cn } from "@/lib/utils";

/** Pill-shaped Dark/Light theme toggle — animated thumb. */
const ThemeToggle = ({ compact = false }: { compact?: boolean }) => {
  const theme = useInventoryStore((s) => s.theme);
  const setTheme = useInventoryStore((s) => s.setTheme);
  const isLight = theme === "light";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isLight}
      aria-label="Toggle dark / light mode"
      onClick={() => setTheme(isLight ? "dark" : "light")}
      className={cn(
        "relative inline-flex items-center rounded-full border border-border bg-card transition-colors",
        "hover:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/40",
        compact ? "h-8 w-[64px]" : "h-9 w-[72px]",
      )}
    >
      {/* Track icons */}
      <span className="absolute left-2 inline-grid h-5 w-5 place-items-center text-muted-foreground">
        <Moon className="h-3.5 w-3.5" />
      </span>
      <span className="absolute right-2 inline-grid h-5 w-5 place-items-center text-muted-foreground">
        <Sun className="h-3.5 w-3.5" />
      </span>
      {/* Thumb */}
      <span
        className={cn(
          "absolute top-1/2 -translate-y-1/2 inline-grid place-items-center rounded-full bg-primary text-primary-foreground shadow transition-all duration-300",
          compact ? "h-6 w-6" : "h-7 w-7",
          isLight
            ? compact
              ? "left-[34px]"
              : "left-[40px]"
            : "left-1",
        )}
      >
        {isLight ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
      </span>
    </button>
  );
};

export default ThemeToggle;