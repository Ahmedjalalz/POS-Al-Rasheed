import { useState } from "react";
import PageHeader from "@/components/PageHeader";
import { Package, ShoppingBag, AlertTriangle, Eye, EyeOff, Lock, Wallet, Archive } from "lucide-react";
import { formatPkr, orderTotal } from "@/data/mock";
import { useInventoryStore } from "@/stores/inventoryStore";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const Dashboard = () => {
  const PRODUCTS = useInventoryStore((s) => s.products);
  const ORDERS = useInventoryStore((s) => s.orders);
  const DELETIONS = useInventoryStore((s) => s.deletions);
  const profitUnlocked = useInventoryStore((s) => s.profitUnlocked);
  const setProfitUnlocked = useInventoryStore((s) => s.setProfitUnlocked);
  const role = useInventoryStore((s) => s.role);

  const lowStock = PRODUCTS.filter((p) => p.stock <= 10);
  const revenue = ORDERS.reduce((s, o) => s + orderTotal(o), 0);

  // Profit = sum over all orders & items of (sellingPrice - costPrice) * qty
  // (excludes tax — uses item-level prices only)
  const profit = ORDERS.reduce((sum, o) => {
    return (
      sum +
      o.items.reduce((s, line) => {
        const product = PRODUCTS.find((p) => p.id === line.productId);
        const cost = product?.costPrice ?? 0;
        return s + (line.price - cost) * line.qty;
      }, 0)
    );
  }, 0);

  const [loginOpen, setLoginOpen] = useState(false);
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });

  const handleEyeClick = () => {
    if (profitUnlocked) {
      setProfitUnlocked(false);
      return;
    }
    // Owner can reveal directly
    if (role === "owner") {
      setProfitUnlocked(true);
      toast.success("Profit revealed");
      return;
    }
    setLoginForm({ username: "", password: "" });
    setLoginOpen(true);
  };

  const handleLogin = () => {
    // Accept username+password OR just owner password (faster flow)
    const ok =
      (loginForm.username === "dpwbilal" && loginForm.password === "batainkrwalo") ||
      (loginForm.username === "" && loginForm.password === "batainkrwalo");
    if (ok) {
      setProfitUnlocked(true);
      setLoginOpen(false);
      toast.success("Profit unlocked for this session");
    } else {
      toast.error("Incorrect Owner password");
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto">
      <PageHeader title="Dashboard" subtitle="Welcome back. Here's a snapshot of your store." />

      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3 sm:gap-4 mb-6">
        <Stat icon={Package} label="Products" value={PRODUCTS.length.toString()} />
        <Stat icon={ShoppingBag} label="Orders" value={ORDERS.length.toString()} />
        <Stat icon={Wallet} label="Total Revenue" value={formatPkr(revenue)} />
        <ProfitStat profit={profit} unlocked={profitUnlocked} onToggle={handleEyeClick} />
        <Stat icon={AlertTriangle} label="Low Stock" value={lowStock.length.toString()} accent />
      </div>

      <div className="rounded-xl border border-border bg-card p-4 sm:p-6">
        <h2 className="font-semibold mb-4">Low Stock Alerts</h2>
        <div className="space-y-2">
          {lowStock.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-background/40 px-3 sm:px-4 py-3">
              <div className="font-medium truncate">{p.name}</div>
              <div className="text-sm text-warning font-semibold shrink-0">{p.stock} left</div>
            </div>
          ))}
          {lowStock.length === 0 && <div className="text-sm text-muted-foreground">All products are well-stocked.</div>}
        </div>
      </div>

      {/* Returns & Waste Logs */}
      <div className="mt-6 rounded-xl border border-border bg-card p-4 sm:p-6">
        <div className="flex items-center justify-between mb-4 gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Archive className="h-4 w-4 text-destructive shrink-0" />
            <h2 className="font-semibold truncate">Returns &amp; Waste Logs</h2>
          </div>
          <span className="text-xs text-muted-foreground shrink-0">{DELETIONS.length} entries</span>
        </div>
        {DELETIONS.length === 0 ? (
          <div className="text-sm text-muted-foreground">No deletions yet. Removed products will be archived here.</div>
        ) : (
          <div className="space-y-2">
            {DELETIONS.map((d) => (
              <div key={d.id} className="rounded-lg border border-border/60 bg-background/40 p-3 sm:p-4">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{d.productName}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {d.category} · {d.deletedAt} · by {d.deletedBy}
                    </div>
                  </div>
                  <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset bg-destructive/15 text-destructive ring-destructive/30 shrink-0">
                    {d.reason}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 text-[11px]">
                  <div>
                    <div className="text-muted-foreground">Cost</div>
                    <div className="font-medium text-xs">{formatPkr(d.costPrice)}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Sell</div>
                    <div className="font-medium text-xs">{formatPkr(d.sellingPrice)}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Stock at delete</div>
                    <div className="font-medium text-xs">{d.stock} units</div>
                  </div>
                </div>
                <p className="mt-2 text-xs text-muted-foreground italic">"{d.comment}"</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Profit auth modal */}
      <Dialog open={loginOpen} onOpenChange={setLoginOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-primary" /> Authentication required
            </DialogTitle>
            <p className="text-sm text-muted-foreground">Sign in to reveal profit data.</p>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Username</label>
              <input
                value={loginForm.username}
                onChange={(e) => setLoginForm((f) => ({ ...f, username: e.target.value }))}
                autoComplete="username"
                className="w-full rounded-lg bg-input border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Password</label>
              <input
                type="password"
                value={loginForm.password}
                onChange={(e) => setLoginForm((f) => ({ ...f, password: e.target.value }))}
                onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                autoComplete="current-password"
                className="w-full rounded-lg bg-input border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition"
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-2">
            <button
              onClick={() => setLoginOpen(false)}
              className="inline-flex items-center justify-center rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-surface hover:text-foreground transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleLogin}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-glow transition-colors"
            >
              Unlock
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const Stat = ({ icon: Icon, label, value, accent }: { icon: React.ElementType; label: string; value: string; accent?: boolean }) => (
  <div className="stat-card">
    <div className="flex items-center justify-between">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className={`h-9 w-9 shrink-0 rounded-lg grid place-items-center ring-1 ${accent ? "bg-warning/15 text-warning ring-warning/20" : "bg-primary/15 text-primary ring-primary/20"}`}>
        <Icon className="h-4 w-4" />
      </div>
    </div>
    <div className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight break-words">{value}</div>
  </div>
);

const ProfitStat = ({ profit, unlocked, onToggle }: { profit: number; unlocked: boolean; onToggle: () => void }) => (
  <div className="stat-card">
    <div className="flex items-center justify-between">
      <span className="text-sm text-muted-foreground">Total Profit</span>
      <div className="flex items-center gap-1.5">
        <button
          onClick={onToggle}
          aria-label={unlocked ? "Hide profit" : "Reveal profit"}
          className="h-9 w-9 shrink-0 rounded-lg grid place-items-center ring-1 bg-success/15 text-success ring-success/20 hover:bg-success/25 transition-colors"
        >
          {unlocked ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
    <div className={cn("mt-3 profit-frost inline-block", unlocked && "is-revealed")}>
      <div
        className={cn(
          "text-2xl sm:text-3xl font-bold tracking-tight break-words select-none px-1 transition-opacity duration-500",
          unlocked ? "text-success" : "text-foreground/80",
        )}
        aria-hidden={!unlocked}
      >
        {formatPkr(profit)}
      </div>
    </div>
    {unlocked && (
      <button
        onClick={onToggle}
        className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors animate-fade-in"
      >
        <EyeOff className="h-3 w-3" /> Hide
      </button>
    )}
  </div>
);

export default Dashboard;