import { Outlet, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { Menu, Store } from "lucide-react";
import Sidebar from "./Sidebar";
import ThemeToggle from "./ThemeToggle";
import { cn } from "@/lib/utils";
import { useInventoryStore } from "@/stores/inventoryStore";

const AppLayout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const theme = useInventoryStore((s) => s.theme);

  // Apply theme to <html> so design tokens flip globally.
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "light") root.classList.add("light");
    else root.classList.remove("light");
  }, [theme]);

  // Global "/" shortcut → focus the page-level search input.
  // Pages register a CustomEvent listener `bs:focus-search`.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== "/") return;
      const t = e.target as HTMLElement | null;
      const tag = t?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || t?.isContentEditable) return;
      e.preventDefault();
      window.dispatchEvent(new CustomEvent("bs:focus-search"));
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      <div className="hidden md:block">
        <Sidebar />
      </div>

      <div
        className={cn(
          "md:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-200",
          mobileOpen ? "opacity-100" : "opacity-0 pointer-events-none",
        )}
        onClick={() => setMobileOpen(false)}
      />
      <div
        className={cn(
          "md:hidden fixed inset-y-0 left-0 z-50 w-[80%] max-w-[280px] transform transition-transform duration-300",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <Sidebar inDrawer onNavigate={() => setMobileOpen(false)} />
      </div>

      <div className="flex flex-1 min-w-0 flex-col">
        <header className="md:hidden sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-sidebar/95 backdrop-blur px-4 py-3">
          <button
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="h-10 w-10 grid place-items-center rounded-lg text-foreground hover:bg-sidebar-accent transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-md bg-primary/15 text-primary grid place-items-center ring-1 ring-primary/30">
              <Store className="h-4 w-4" />
            </div>
            <span className="font-semibold truncate">Al Rashid Auto Spare Parts</span>
          </div>
          <ThemeToggle compact />
        </header>

        <main className="flex-1 min-w-0 overflow-x-hidden animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppLayout;