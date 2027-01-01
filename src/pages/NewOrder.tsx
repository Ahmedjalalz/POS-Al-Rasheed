import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Minus,
  Plus,
  Trash2,
  ShoppingCart,
  CheckCircle2,
  X,
  ChevronRight,
  Package2,
  MoreVertical,
  RotateCcw,
  Keyboard,
  Lock,
  Printer,
  Banknote,
  Globe,
} from "lucide-react";
import PageHeader from "@/components/PageHeader";
import {
  formatPkr,
  orderTotal,
  type Category,
  type PaymentMethod,
  type Product,
} from "@/data/mock";
import { useInventoryStore } from "@/stores/inventoryStore";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Filter = "All" | Category;
interface CartItem { id: string; name: string; price: number; qty: number; }

const PAYMENTS: { value: PaymentMethod; icon: typeof Banknote }[] = [
  { value: "Cash", icon: Banknote },
  { value: "Online", icon: Globe },
];

const NewOrder = () => {
  const PRODUCTS = useInventoryStore((s) => s.products);
  const CATEGORIES = useInventoryStore((s) => s.categories);
  const ORDERS = useInventoryStore((s) => s.orders);
  const SHORTCUTS = useInventoryStore((s) => s.shortcuts);
  const upsertShortcut = useInventoryStore((s) => s.upsertShortcut);
  const removeShortcut = useInventoryStore((s) => s.removeShortcut);
  const returnOrderItem = useInventoryStore((s) => s.returnOrderItem);
  const role = useInventoryStore((s) => s.role);

  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [openBrand, setOpenBrand] = useState<{ brand: string; category: Category } | null>(null);

  const [payment, setPayment] = useState<PaymentMethod>("Cash");
  const [customerName, setCustomerName] = useState("");
  const [printReceipt, setPrintReceipt] = useState(true);

  // Quick Action: Returns
  const [returnsOpen, setReturnsOpen] = useState(false);

  // Quick Action: Shortcuts
  const [shortcutsAuthOpen, setShortcutsAuthOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [shortcutPwd, setShortcutPwd] = useState("");

  // Last completed order — for receipt print
  const [lastReceipt, setLastReceipt] = useState<{
    id: string;
    date: string;
    items: CartItem[];
    total: number;
    payment: PaymentMethod;
    cashier: string;
    customerName?: string;
  } | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);

  // Listen for global "/" focus event from AppLayout
  useEffect(() => {
    const focus = () => searchRef.current?.focus();
    window.addEventListener("bs:focus-search", focus);
    return () => window.removeEventListener("bs:focus-search", focus);
  }, []);

  // Quick Key 'Y' opens Returns
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "y" && e.key !== "Y") return;
      const t = e.target as HTMLElement | null;
      const tag = t?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || t?.isContentEditable) return;
      e.preventDefault();
      setReturnsOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /** Filter products by chip + search, then group by brand. */
  const brandGroups = useMemo(() => {
    const filtered = PRODUCTS.filter(
      (p) => filter === "All" || p.category === filter,
    ).filter((p) => {
      const q = query.toLowerCase();
      return (
        p.brand.toLowerCase().includes(q) ||
        p.variant.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q)
      );
    });
    const map = new Map<string, { brand: string; category: Category; variants: Product[] }>();
    for (const p of filtered) {
      const key = `${p.brand}__${p.category}`;
      if (!map.has(key)) {
        map.set(key, { brand: p.brand, category: p.category, variants: [] });
      }
      map.get(key)!.variants.push(p);
    }
    return Array.from(map.values()).sort((a, b) => a.brand.localeCompare(b.brand));
  }, [PRODUCTS, filter, query]);

  const variantsForOpenBrand = useMemo(() => {
    if (!openBrand) return [];
    return PRODUCTS.filter(
      (p) => p.brand === openBrand.brand && p.category === openBrand.category,
    );
  }, [PRODUCTS, openBrand]);

  const add = (id: string) => {
    const p = PRODUCTS.find((x) => x.id === id);
    if (!p) return;
    if (p.stock <= 0) {
      toast.error("Out of stock");
      return;
    }
    setCart((c) => {
      const ex = c.find((i) => i.id === id);
      if (ex) return c.map((i) => (i.id === id ? { ...i, qty: Math.min(i.qty + 1, p.stock) } : i));
      return [...c, { id: p.id, name: p.name, price: p.sellingPrice, qty: 1 }];
    });
  };
  const dec = (id: string) =>
    setCart((c) => c.flatMap((i) => (i.id === id ? (i.qty <= 1 ? [] : [{ ...i, qty: i.qty - 1 }]) : [i])));
  const remove = (id: string) => setCart((c) => c.filter((i) => i.id !== id));

  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const itemCount = cart.reduce((s, i) => s + i.qty, 0);
  const qtyOf = (id: string) => cart.find((i) => i.id === id)?.qty ?? 0;

  /** Shortcut-code: if the search exactly matches a code, Enter adds the product. */
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    const code = query.trim();
    if (!code) return;
    const match = SHORTCUTS.find((s) => s.code === code);
    if (match) {
      add(match.productId);
      const p = PRODUCTS.find((x) => x.id === match.productId);
      toast.success(`Added: ${p?.name ?? match.productId}`, { description: `Code "${code}"` });
      setQuery("");
      e.preventDefault();
    }
  };

  const complete = () => {
    if (cart.length === 0) return;
    const items = cart.map((i) => ({
      productId: i.id,
      name: i.name,
      price: i.price,
      qty: i.qty,
    }));
    const cashier = role === "owner" ? "Owner" : "Employee";
    const trimmedCustomer = customerName.trim();
    useInventoryStore
      .getState()
      .completeOrder(items, cashier, payment, trimmedCustomer || undefined);
    const receipt = {
      id: `ORD-${String(ORDERS.length + 1).padStart(3, "0")}`,
      date: new Date().toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      items: [...cart],
      total,
      payment,
      cashier,
      ...(trimmedCustomer ? { customerName: trimmedCustomer } : {}),
    };
    toast.success("Order completed", { description: `Total ${formatPkr(total)} · ${payment}` });
    setCart([]);
    setCustomerName("");
    if (printReceipt) {
      setLastReceipt(receipt);
      // Wait for the receipt DOM to render before invoking print.
      requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
    }
  };

  const handleShortcutsClick = () => {
    if (role === "owner") {
      setShortcutsOpen(true);
      return;
    }
    setShortcutPwd("");
    setShortcutsAuthOpen(true);
  };

  const verifyShortcutPwd = () => {
    if (shortcutPwd === "batainkrwalo") {
      setShortcutsAuthOpen(false);
      setShortcutsOpen(true);
    } else {
      toast.error("Incorrect Owner password");
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1500px] mx-auto pb-32 lg:pb-8">
      <PageHeader title="New Order" subtitle="Build a customer order from your inventory.">
        <QuickActionMenu
          onReturns={() => setReturnsOpen(true)}
          onShortcuts={handleShortcutsClick}
        />
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_380px] gap-6 items-start">
        {/* Products */}
        <div>
          <div className="space-y-4 mb-5">
            <div className="relative w-full sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search brand, variant, or shortcut code… (press / to focus)"
                className="w-full rounded-lg bg-input border border-border pl-10 pr-3 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 sm:flex-wrap sm:overflow-visible">
              {(["All", ...CATEGORIES] as Filter[]).map((c) => (
                <button key={c} onClick={() => setFilter(c)} className={cn("chip whitespace-nowrap shrink-0", filter === c && "chip-active")}>
                  {c === "All" ? "All Products" : c}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {brandGroups.map((g) => {
              const totalStock = g.variants.reduce((s, v) => s + v.stock, 0);
              const inCart = g.variants.reduce((s, v) => s + qtyOf(v.id), 0);
              return (
                <button
                  key={`${g.brand}-${g.category}`}
                  onClick={() => setOpenBrand({ brand: g.brand, category: g.category })}
                  className={cn(
                    "relative flex flex-col justify-between h-full text-left rounded-xl border border-border bg-card p-3.5 sm:p-4 transition-all",
                    "hover:border-primary/60 hover:shadow-[0_0_0_1px_hsl(var(--primary)/0.5),0_8px_24px_-12px_hsl(var(--primary)/0.4)]",
                    "focus:outline-none focus:ring-2 focus:ring-primary/40",
                  )}
                >
                  {inCart > 0 && (
                    <span className="absolute top-2.5 right-2.5 h-6 min-w-[24px] px-1.5 grid place-items-center rounded-full bg-primary text-primary-foreground text-xs font-bold animate-scale-in">
                      {inCart}
                    </span>
                  )}
                  <div className="flex items-start gap-2.5 pr-6">
                    <div className="h-9 w-9 rounded-md bg-primary/10 text-primary grid place-items-center ring-1 ring-primary/20 shrink-0">
                      <Package2 className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{g.category}</div>
                      <div className="font-semibold leading-snug text-sm sm:text-base break-words">{g.brand}</div>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">{g.variants.length} variant{g.variants.length === 1 ? "" : "s"}</span>
                    <span className={cn(
                      "inline-flex items-center gap-1 text-xs font-medium",
                      totalStock > 0 ? "text-primary" : "text-destructive",
                    )}>
                      View <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
            {brandGroups.length === 0 && (
              <div className="col-span-full rounded-xl border border-border bg-card px-5 py-12 text-center text-muted-foreground">
                No products match your filters.
              </div>
            )}
          </div>
        </div>

        {/* Cart — sticky sidebar (theme-aware) */}
        <aside className="hidden lg:flex lg:sticky lg:top-6 self-start rounded-xl border border-border flex-col max-h-[calc(100vh-3rem)] bg-card shadow-[0_10px_40px_-12px_hsl(var(--primary)/0.25)]">
          <div className="px-5 py-4 border-b border-border flex items-center gap-2">
            <ShoppingCart className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Current Order</h2>
            <span className="ml-auto text-xs text-muted-foreground">{itemCount} items</span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {cart.length === 0 && (
              <div className="text-center py-10 text-sm text-muted-foreground">
                <ShoppingCart className="h-8 w-8 mx-auto mb-2 opacity-50" />
                Cart is empty. Tap a product to add.
              </div>
            )}
            {cart.map((i) => (
              <div key={i.id} className="rounded-lg bg-background/40 border border-border/60 p-3 animate-fade-in">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{i.name}</div>
                    <div className="text-xs text-muted-foreground">{formatPkr(i.price)} each</div>
                  </div>
                  <button onClick={() => remove(i.id)} className="text-muted-foreground hover:text-destructive transition-colors">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <div className="inline-flex items-center rounded-md border border-border bg-card">
                    <button onClick={() => dec(i.id)} className="h-7 w-7 grid place-items-center hover:bg-surface rounded-l-md transition-colors">
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-medium">{i.qty}</span>
                    <button onClick={() => add(i.id)} className="h-7 w-7 grid place-items-center hover:bg-surface rounded-r-md transition-colors">
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="font-semibold">{formatPkr(i.price * i.qty)}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-border p-5 space-y-3">
            {/* Customer Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="customer-name-desktop"
                className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
              >
                Customer Name
              </label>
              <input
                id="customer-name-desktop"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter customer name (optional)"
                className="w-full rounded-lg border border-border bg-background/60 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            {/* Payment selector */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Payment</label>
              <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-background/40 p-1 ring-1 ring-border">
                {PAYMENTS.map(({ value, icon: Icon }) => (
                  <button
                    key={value}
                    onClick={() => setPayment(value)}
                    className={cn(
                      "inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors",
                      payment === value
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {value}
                  </button>
                ))}
              </div>
            </div>

            {/* Print toggle */}
            <label className="flex items-center justify-between gap-3 rounded-lg bg-background/40 px-3 py-2 ring-1 ring-border cursor-pointer">
              <span className="inline-flex items-center gap-2 text-sm">
                <Printer className="h-4 w-4 text-muted-foreground" />
                Print Receipt
              </span>
              <span className={cn("relative h-5 w-9 rounded-full transition-colors", printReceipt ? "bg-primary" : "bg-muted")}>
                <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-background transition-all", printReceipt ? "left-[18px]" : "left-0.5")} />
              </span>
              <input
                type="checkbox"
                className="sr-only"
                checked={printReceipt}
                onChange={(e) => setPrintReceipt(e.target.checked)}
              />
            </label>

            <div className="flex items-baseline justify-between pt-1">
              <span className="text-sm text-muted-foreground">Total</span>
              <span className="text-2xl font-bold text-primary">{formatPkr(total)}</span>
            </div>
            <button
              disabled={cart.length === 0}
              onClick={complete}
              className="mt-1 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary-glow transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CheckCircle2 className="h-4 w-4" /> Complete Order
            </button>
          </div>
        </aside>
      </div>

      {/* Variant picker modal */}
      <Dialog open={!!openBrand} onOpenChange={(v) => !v && setOpenBrand(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="break-words pr-4">{openBrand?.brand}</DialogTitle>
            <p className="text-xs text-muted-foreground">{openBrand?.category} · choose a variant</p>
          </DialogHeader>
          <div className="space-y-2 py-1 max-h-[60vh] overflow-y-auto">
            {variantsForOpenBrand.map((v) => {
              const q = qtyOf(v.id);
              const out = v.stock <= 0;
              return (
                <div
                  key={v.id}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-lg border border-border bg-background/40 p-3",
                    out && "opacity-60",
                  )}
                >
                  <div className="min-w-0">
                    <div className="font-medium text-sm break-words">{v.variant}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatPkr(v.sellingPrice)} · {v.stock} in stock
                    </div>
                  </div>
                  {q > 0 ? (
                    <div className="inline-flex items-center rounded-md border border-border bg-card shrink-0">
                      <button onClick={() => dec(v.id)} className="h-8 w-8 grid place-items-center hover:bg-surface rounded-l-md transition-colors">
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-medium">{q}</span>
                      <button onClick={() => add(v.id)} disabled={q >= v.stock} className="h-8 w-8 grid place-items-center hover:bg-surface rounded-r-md transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => add(v.id)}
                      disabled={out}
                      className="shrink-0 inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary-glow transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add
                    </button>
                  )}
                </div>
              );
            })}
            {variantsForOpenBrand.length === 0 && (
              <div className="text-center text-sm text-muted-foreground py-6">No variants.</div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Returns modal */}
      <ReturnsDialog
        open={returnsOpen}
        onClose={() => setReturnsOpen(false)}
        onReturn={(orderId, productId) => {
          returnOrderItem(orderId, productId);
          toast.success("Item returned to stock");
        }}
      />

      {/* Shortcuts owner-password gate */}
      <Dialog open={shortcutsAuthOpen} onOpenChange={setShortcutsAuthOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-primary" /> Owner password required
            </DialogTitle>
            <p className="text-sm text-muted-foreground">Enter the Owner password to manage shortcut codes.</p>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              verifyShortcutPwd();
            }}
            className="space-y-3 py-2"
          >
            <input
              autoFocus
              type="password"
              value={shortcutPwd}
              onChange={(e) => setShortcutPwd(e.target.value)}
              placeholder="Owner password"
              className="w-full rounded-lg bg-input border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition"
            />
            <DialogFooter className="gap-2 sm:gap-2">
              <button type="button" onClick={() => setShortcutsAuthOpen(false)} className="inline-flex items-center justify-center rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-surface hover:text-foreground transition-colors">
                Cancel
              </button>
              <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-glow transition-colors">
                Continue
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Shortcuts manager */}
      <ShortcutsDialog
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        shortcuts={SHORTCUTS}
        products={PRODUCTS}
        onSave={upsertShortcut}
        onRemove={removeShortcut}
      />

      {/* Mobile floating cart */}
      <MobileCart
        cart={cart}
        total={total}
        customerName={customerName}
        setCustomerName={setCustomerName}
        payment={payment}
        setPayment={setPayment}
        printReceipt={printReceipt}
        setPrintReceipt={setPrintReceipt}
        onAdd={add}
        onDec={dec}
        onRemove={remove}
        onComplete={complete}
      />

      {/* Hidden print-only receipt */}
      {lastReceipt && <ReceiptPrint receipt={lastReceipt} />}
    </div>
  );
};

/* ---------------- Quick Action menu ---------------- */

const QuickActionMenu = ({
  onReturns,
  onShortcuts,
}: {
  onReturns: () => void;
  onShortcuts: () => void;
}) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-foreground hover:bg-surface transition-colors">
        <MoreVertical className="h-4 w-4" /> Quick Actions
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="w-52">
      <DropdownMenuItem onClick={onReturns} className="cursor-pointer">
        <RotateCcw className="h-4 w-4 mr-2" /> Returns
        <span className="ml-auto text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground">Y</span>
      </DropdownMenuItem>
      <DropdownMenuItem onClick={onShortcuts} className="cursor-pointer">
        <Keyboard className="h-4 w-4 mr-2" /> Shortcuts Manager
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

/* ---------------- Returns dialog ---------------- */

const ReturnsDialog = ({
  open,
  onClose,
  onReturn,
}: {
  open: boolean;
  onClose: () => void;
  onReturn: (orderId: string, productId: string) => void;
}) => {
  const orders = useInventoryStore((s) => s.orders);
  const [q, setQ] = useState("");
  const filtered = orders.filter(
    (o) =>
      !q ||
      o.id.toLowerCase().includes(q.toLowerCase()) ||
      o.items.some((i) => i.name.toLowerCase().includes(q.toLowerCase())),
  );

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RotateCcw className="h-4 w-4 text-primary" /> Returns
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            Pick a previous sale and return an item to stock. No password required.
          </p>
        </DialogHeader>
        <div className="space-y-3">
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by order ID or product name…"
            className="w-full rounded-lg bg-input border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition"
          />
          <div className="max-h-[55vh] overflow-y-auto space-y-3">
            {filtered.length === 0 && (
              <div className="text-center py-8 text-sm text-muted-foreground">
                No orders found.
              </div>
            )}
            {filtered.map((o) => (
              <div key={o.id} className="rounded-lg border border-border bg-background/40 p-3">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <div className="font-mono text-primary text-sm truncate">{o.id}</div>
                    <div className="text-[11px] text-muted-foreground">{o.date} · {o.payment}</div>
                  </div>
                  <span className="text-xs font-semibold">{formatPkr(orderTotal(o))}</span>
                </div>
                <ul className="divide-y divide-border/60">
                  {o.items.map((i) => (
                    <li key={i.productId} className="flex items-center justify-between gap-2 py-2">
                      <div className="min-w-0">
                        <div className={cn("text-sm truncate", i.returned && "line-through text-muted-foreground")}>{i.name}</div>
                        <div className="text-[11px] text-muted-foreground">{i.qty} × {formatPkr(i.price)}</div>
                      </div>
                      <button
                        disabled={i.returned}
                        onClick={() => onReturn(o.id, i.productId)}
                        className="inline-flex items-center gap-1 rounded-md bg-warning/15 text-warning ring-1 ring-warning/30 px-2.5 py-1 text-xs font-semibold hover:bg-warning/25 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <RotateCcw className="h-3 w-3" /> {i.returned ? "Returned" : "Return"}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

/* ---------------- Shortcuts Manager ---------------- */

const ShortcutsDialog = ({
  open,
  onClose,
  shortcuts,
  products,
  onSave,
  onRemove,
}: {
  open: boolean;
  onClose: () => void;
  shortcuts: { code: string; productId: string }[];
  products: Product[];
  onSave: (code: string, productId: string) => void;
  onRemove: (code: string) => void;
}) => {
  const [code, setCode] = useState("");
  const [productId, setProductId] = useState<string>("");

  const submit = () => {
    const c = code.trim();
    if (!c) return toast.error("Code is required");
    if (!productId) return toast.error("Select a product");
    onSave(c, productId);
    toast.success(`Code "${c}" linked`);
    setCode("");
    setProductId("");
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-primary" /> Shortcuts Manager
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            Type a code in the search bar and press Enter to instantly add the linked product.
          </p>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid grid-cols-[100px_1fr_auto] gap-2 items-end">
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Code</label>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="1"
                className="w-full rounded-lg bg-input border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Product</label>
              <Select value={productId} onValueChange={setProductId}>
                <SelectTrigger><SelectValue placeholder="Select a product…" /></SelectTrigger>
                <SelectContent className="max-h-[40vh]">
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <button
              onClick={submit}
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-glow transition-colors"
            >
              <Plus className="h-4 w-4" /> Save
            </button>
          </div>

          <div className="rounded-lg border border-border bg-background/40">
            <div className="px-3 py-2 border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
              Existing shortcuts ({shortcuts.length})
            </div>
            <div className="max-h-[40vh] overflow-y-auto">
              {shortcuts.length === 0 && (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  No shortcuts yet. e.g. add "1" → Sufi (1000ml) for instant billing.
                </div>
              )}
              {shortcuts.map((s) => {
                const p = products.find((x) => x.id === s.productId);
                return (
                  <div key={s.code} className="flex items-center justify-between gap-2 px-3 py-2 border-b border-border/60 last:border-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs px-2 py-1 rounded bg-primary/15 text-primary ring-1 ring-primary/30">
                        {s.code}
                      </span>
                      <span className="text-sm truncate">{p?.name ?? "(deleted)"}</span>
                    </div>
                    <button
                      onClick={() => onRemove(s.code)}
                      className="text-muted-foreground hover:text-destructive transition-colors"
                      aria-label="Remove shortcut"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

/* ---------------- Mobile Cart ---------------- */

interface MobileCartProps {
  cart: CartItem[];
  total: number;
  customerName: string;
  setCustomerName: (v: string) => void;
  payment: PaymentMethod;
  setPayment: (p: PaymentMethod) => void;
  printReceipt: boolean;
  setPrintReceipt: (v: boolean) => void;
  onAdd: (id: string) => void;
  onDec: (id: string) => void;
  onRemove: (id: string) => void;
  onComplete: () => void;
}

const MobileCart = ({ cart, total, customerName, setCustomerName, payment, setPayment, printReceipt, setPrintReceipt, onAdd, onDec, onRemove, onComplete }: MobileCartProps) => {
  const [open, setOpen] = useState(false);
  const itemCount = cart.reduce((s, i) => s + i.qty, 0);

  return (
    <div className="lg:hidden">
      <button
        onClick={() => setOpen(true)}
        disabled={itemCount === 0}
        className={cn(
          "fixed bottom-0 inset-x-0 z-30 flex items-center justify-between gap-3 px-4 py-3 border-t border-border bg-card/95 backdrop-blur transition-opacity",
          itemCount === 0 && "opacity-90",
        )}
      >
        <div className="flex items-center gap-2">
          <div className="relative">
            <ShoppingCart className="h-5 w-5 text-primary" />
            {itemCount > 0 && (
              <span className="absolute -top-2 -right-2 h-5 min-w-[20px] px-1 grid place-items-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                {itemCount}
              </span>
            )}
          </div>
          <span className="text-sm font-medium">{itemCount === 0 ? "Cart empty" : "View cart"}</span>
        </div>
        <span className="text-base font-bold text-primary">{formatPkr(total)}</span>
      </button>

      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity",
          open ? "opacity-100" : "opacity-0 pointer-events-none",
        )}
        onClick={() => setOpen(false)}
      />
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 max-h-[88vh] flex flex-col rounded-t-2xl border-t border-border bg-card transition-transform duration-300",
          open ? "translate-y-0" : "translate-y-full",
        )}
      >
        <div className="px-5 py-4 border-b border-border flex items-center gap-2">
          <ShoppingCart className="h-4 w-4 text-primary" />
          <h2 className="font-semibold">Current Order</h2>
          <span className="ml-auto text-xs text-muted-foreground">{itemCount} items</span>
          <button
            onClick={() => setOpen(false)}
            className="ml-2 h-8 w-8 grid place-items-center rounded-md text-muted-foreground hover:bg-surface hover:text-foreground transition-colors"
            aria-label="Close cart"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {cart.length === 0 && (
            <div className="text-center py-10 text-sm text-muted-foreground">
              <ShoppingCart className="h-8 w-8 mx-auto mb-2 opacity-50" />
              Cart is empty.
            </div>
          )}
          {cart.map((i) => (
            <div key={i.id} className="rounded-lg bg-background/40 border border-border/60 p-3 animate-fade-in">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-medium truncate">{i.name}</div>
                  <div className="text-xs text-muted-foreground">{formatPkr(i.price)} each</div>
                </div>
                <button onClick={() => onRemove(i.id)} className="text-muted-foreground hover:text-destructive transition-colors">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <div className="inline-flex items-center rounded-md border border-border bg-card">
                  <button onClick={() => onDec(i.id)} className="h-8 w-8 grid place-items-center hover:bg-surface rounded-l-md transition-colors">
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm font-medium">{i.qty}</span>
                  <button onClick={() => onAdd(i.id)} className="h-8 w-8 grid place-items-center hover:bg-surface rounded-r-md transition-colors">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="font-semibold">{formatPkr(i.price * i.qty)}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-border p-4 sm:p-5 space-y-3">
          <div className="space-y-1.5">
            <label
              htmlFor="customer-name-mobile"
              className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
            >
              Customer Name
            </label>
            <input
              id="customer-name-mobile"
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Enter customer name (optional)"
              className="w-full rounded-lg border border-border bg-background/60 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-background/40 p-1 ring-1 ring-border">
            {PAYMENTS.map(({ value, icon: Icon }) => (
              <button
                key={value}
                onClick={() => setPayment(value)}
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors",
                  payment === value
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {value}
              </button>
            ))}
          </div>

          <label className="flex items-center justify-between gap-3 rounded-lg bg-background/40 px-3 py-2 ring-1 ring-border cursor-pointer">
            <span className="inline-flex items-center gap-2 text-sm">
              <Printer className="h-4 w-4 text-muted-foreground" />
              Print Receipt
            </span>
            <span className={cn("relative h-5 w-9 rounded-full transition-colors", printReceipt ? "bg-primary" : "bg-muted")}>
              <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-background transition-all", printReceipt ? "left-[18px]" : "left-0.5")} />
            </span>
            <input type="checkbox" className="sr-only" checked={printReceipt} onChange={(e) => setPrintReceipt(e.target.checked)} />
          </label>

          <div className="flex items-baseline justify-between pt-1">
            <span className="text-sm text-muted-foreground">Total</span>
            <span className="text-2xl font-bold text-primary">{formatPkr(total)}</span>
          </div>
          <button
            disabled={cart.length === 0}
            onClick={() => {
              onComplete();
              setOpen(false);
            }}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary-glow transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <CheckCircle2 className="h-4 w-4" /> Complete Order
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Print-only thermal receipt ---------------- */

const ReceiptPrint = ({
  receipt,
}: {
  receipt: {
    id: string;
    date: string;
    items: CartItem[];
    total: number;
    payment: PaymentMethod;
    cashier: string;
    customerName?: string;
  };
}) => (
  <div className="receipt-print" style={{ display: "none" }}>
    <div style={{ textAlign: "center", marginBottom: 6 }}>
      <div style={{ fontWeight: 700, fontSize: 13 }}>Al Rasheed Auto Spare Parts</div>
      <div style={{ fontSize: 11 }}>Highway road Faqirwali</div>
      <div style={{ fontSize: 11 }}>Tel: 03000613665</div>
    </div>
    <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />
    <div>Order: {receipt.id}</div>
    <div>Date:  {receipt.date}</div>
    {receipt.customerName && <div>Customer: {receipt.customerName}</div>}
    <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />
    {receipt.items.map((i) => (
      <div key={i.id} style={{ marginBottom: 4 }}>
        <div style={{ fontWeight: 600 }}>{i.name}</div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>{i.qty} x {formatPkr(i.price)}</span>
          <span>{formatPkr(i.qty * i.price)}</span>
        </div>
      </div>
    ))}
    <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />
    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 13 }}>
      <span>TOTAL</span>
      <span>{formatPkr(receipt.total)}</span>
    </div>
    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 2 }}>
      <span>Payment</span>
      <span>{receipt.payment}</span>
    </div>
    <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />
    <div style={{ textAlign: "center", marginTop: 6 }}>
      Thank you for your business!
    </div>
  </div>
);

export default NewOrder;