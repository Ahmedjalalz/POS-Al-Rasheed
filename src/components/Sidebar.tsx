import { NavLink } from "@/components/NavLink";
import { LayoutDashboard, Package, PlusSquare, Receipt, Store, ChevronsLeft, LogOut, BarChart3 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useInventoryStore } from "@/stores/inventoryStore";
import ThemeToggle from "./ThemeToggle";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

const baseLinks = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/inventory", label: "Inventory", icon: Package },
  { to: "/new-order", label: "New Order", icon: PlusSquare },
  { to: "/orders", label: "Orders", icon: Receipt },
];

interface SidebarProps {
  /** When true (mobile), sidebar is rendered inside a drawer and collapse toggle is hidden */
  inDrawer?: boolean;
  /** Called when a nav link is clicked — used to close the mobile drawer */
  onNavigate?: () => void;
}

const Sidebar = ({ inDrawer = false, onNavigate }: SidebarProps) => {
  const [collapsed, setCollapsed] = useState(false);
  const isCollapsed = !inDrawer && collapsed;
  const [signOutOpen, setSignOutOpen] = useState(false);
  const navigate = useNavigate();
  const setAppAuthed = useInventoryStore((s) => s.setAppAuthed);
  const setAuthed = useInventoryStore((s) => s.setAuthed);
  const setRole = useInventoryStore((s) => s.setRole);
  const role = useInventoryStore((s) => s.role);
  const setProfitUnlocked = useInventoryStore((s) => s.setProfitUnlocked);

  const links =
    role === "owner"
      ? [...baseLinks, { to: "/reports", label: "Reports", icon: BarChart3 }]
      : baseLinks;

  const confirmSignOut = () => {
    setAppAuthed(false);
    setAuthed(false);
    setRole(null);
    setProfitUnlocked(false);
    setSignOutOpen(false);
    onNavigate?.();
    navigate("/login", { replace: true });
  };

  return (
    <aside
      className={cn(
        "shrink-0 border-r border-border bg-sidebar text-sidebar-foreground transition-all duration-300 flex flex-col h-full",
        !inDrawer && "sticky top-0 h-screen",
        inDrawer ? "w-full" : isCollapsed ? "w-[76px]" : "w-[240px]",
      )}
    >
      {/* Brand */}
      <div className="px-4 py-5 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-primary/15 text-primary grid place-items-center shrink-0 ring-1 ring-primary/30">
            <Store className="h-5 w-5" />
          </div>
          {!isCollapsed && (
            <div className="min-w-0">
              <div className="font-semibold text-sidebar-accent-foreground truncate">Bills Store</div>
              <div className="text-xs text-muted-foreground truncate">Inventory System</div>
            </div>
          )}
        </div>
        {!isCollapsed && (
          <div className="mt-4 flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">Theme</span>
            <ThemeToggle />
          </div>
        )}
        {isCollapsed && (
          <div className="mt-4 flex justify-center">
            <ThemeToggle compact />
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            onClick={onNavigate}
            className="group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
            activeClassName="bg-primary/15 text-primary hover:bg-primary/15 hover:text-primary ring-1 ring-primary/25"
          >
            <l.icon className="h-[18px] w-[18px] shrink-0" />
            {!isCollapsed && <span>{l.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-sidebar-border space-y-2">
        {!inDrawer && (
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
          >
            <ChevronsLeft className={cn("h-4 w-4 transition-transform", isCollapsed && "rotate-180")} />
            {!isCollapsed && <span>Collapse</span>}
          </button>
        )}

        <div className={cn("flex items-center gap-3 rounded-lg p-2", !isCollapsed && "bg-sidebar-accent/40")}>
          <div className="h-9 w-9 rounded-full bg-primary text-primary-foreground grid place-items-center font-semibold shrink-0">
            {role === "owner" ? "O" : "E"}
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-sidebar-accent-foreground truncate">
                {role === "owner" ? "Owner" : "Employee"}
              </div>
              <div className="text-xs text-muted-foreground truncate">
                {role === "owner" ? "Full access" : "Limited access"}
              </div>
            </div>
          )}
        </div>

        <button
          onClick={() => setSignOutOpen(true)}
          className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
        >
          <LogOut className="h-4 w-4" />
          {!isCollapsed && <span>Sign Out</span>}
        </button>
      </div>

      <Dialog open={signOutOpen} onOpenChange={setSignOutOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Sign out?</DialogTitle>
            <p className="text-sm text-muted-foreground">
              Are you sure you want to sign out of Bills Store?
            </p>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <button
              onClick={() => setSignOutOpen(false)}
              className="inline-flex items-center justify-center rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-surface hover:text-foreground transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={confirmSignOut}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground hover:bg-destructive/90 transition-colors"
            >
              Yes, sign out
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </aside>
  );
};

export default Sidebar;