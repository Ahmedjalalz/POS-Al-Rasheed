import { useMemo, useState } from "react";
import { Search, Minus, Plus, Trash2, ShoppingCart, CheckCircle2, X, ChevronRight, Package2 } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { formatPkr, type Category, type Product } from "@/data/mock";
import { useInventoryStore } from "@/stores/inventoryStore";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Filter = "All" | Category;
interface CartItem { id: string; name: string; price: number; qty: number; }

const NewOrder = () => {
  const PRODUCTS = useInventoryStore((s) => s.products);
  const CATEGORIES = useInventoryStore((s) => s.categories);
  const role = useInventoryStore((s) => s.role);
  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [openBrand, setOpenBrand] = useState<{ brand: string; category: Category } | null>(null);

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
    const p = PRODUCTS.find((x) => x.id === id)!;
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

  const complete = () => {
    if (cart.length === 0) return;
    const items = cart.map((i) => ({
      productId: i.id,
      name: i.name,
      price: i.price,
      qty: i.qty,
    }));
    useInventoryStore.getState().completeOrder(items, role === "owner" ? "Owner" : "Employee");
    toast.success("Order completed", { description: `Total ${formatPkr(total)}` });
    setCart([]);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1500px] mx-auto pb-32 lg:pb-8">
      <PageHeader title="New Order" subtitle="Build a customer order from your inventory." />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_380px] gap-6 items-start">
        {/* Products */}
        <div>
          <div className="space-y-4 mb-5">
            <div className="relative w-full sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search brand, variant…"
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

          {/* Brand cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
            {brandGroups.map((g) => {
              const totalStock = g.variants.reduce((s, v) => s + v.stock, 0);
              const inCart = g.variants.reduce((s, v) => s + qtyOf(v.id), 0);
              return (
                <button
                  key={`${g.brand}-${g.category}`}
                  onClick={() => setOpenBrand({ brand: g.brand, category: g.category })}
                  className={cn(
                    "relative text-left rounded-xl border border-border bg-card p-3 sm:p-4 transition-all",
                    "hover:border-primary/60 hover:shadow-[0_0_0_1px_hsl(var(--primary)/0.5),0_8px_24px_-12px_hsl(var(--primary)/0.4)]",
                    "focus:outline-none focus:ring-2 focus:ring-primary/40",
                  )}
                >
                  {inCart > 0 && (
                    <span className="absolute top-2.5 right-2.5 h-6 min-w-[24px] px-1.5 grid place-items-center rounded-full bg-primary text-primary-foreground text-xs font-bold animate-scale-in">
                      {inCart}
                    </span>
                  )}
                  <div className="flex items-start gap-2">
                    <div className="h-9 w-9 rounded-md bg-primary/10 text-primary grid place-items-center ring-1 ring-primary/20 shrink-0">
                      <Package2 className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground truncate">{g.category}</div>
                      <div className="font-semibold leading-snug text-sm sm:text-base truncate">{g.brand}</div>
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

        {/* Cart — sticky dark navy sidebar */}
        <aside className="hidden lg:flex lg:sticky lg:top-6 self-start rounded-xl border border-border flex-col max-h-[calc(100vh-3rem)] bg-[hsl(222_47%_7%)] shadow-[0_10px_40px_-12px_hsl(var(--primary)/0.25)]">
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
              <div key={i.id} className="rounded-lg bg-card/60 border border-border/60 p-3 animate-fade-in">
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

          <div className="border-t border-border p-5 space-y-2.5">
            <div className="flex items-baseline justify-between pt-2">
              <span className="text-sm text-muted-foreground">Total</span>
              <span className="text-2xl font-bold text-primary">{formatPkr(total)}</span>
            </div>
            <button
              disabled={cart.length === 0}
              onClick={complete}
              className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary-glow transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
            <DialogTitle className="truncate">{openBrand?.brand}</DialogTitle>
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
                    <div className="font-medium text-sm truncate">{v.variant}</div>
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

      {/* Mobile floating cart */}
      <MobileCart
        cart={cart}
        total={total}
        onAdd={add}
        onDec={dec}
        onRemove={remove}
        onComplete={complete}
      />
    </div>
  );
};

interface MobileCartProps {
  cart: CartItem[];
  total: number;
  onAdd: (id: string) => void;
  onDec: (id: string) => void;
  onRemove: (id: string) => void;
  onComplete: () => void;
}

const MobileCart = ({ cart, total, onAdd, onDec, onRemove, onComplete }: MobileCartProps) => {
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
          "fixed inset-x-0 bottom-0 z-50 max-h-[85vh] flex flex-col rounded-t-2xl border-t border-border bg-[hsl(222_47%_7%)] transition-transform duration-300",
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
            <div key={i.id} className="rounded-lg bg-card/60 border border-border/60 p-3 animate-fade-in">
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

        <div className="border-t border-border p-4 sm:p-5 space-y-2.5">
          <div className="flex items-baseline justify-between pt-2">
            <span className="text-sm text-muted-foreground">Total</span>
            <span className="text-2xl font-bold text-primary">{formatPkr(total)}</span>
          </div>
          <button
            disabled={cart.length === 0}
            onClick={() => {
              onComplete();
              setOpen(false);
            }}
            className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary-glow transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <CheckCircle2 className="h-4 w-4" /> Complete Order
          </button>
        </div>
      </div>
    </div>
  );
};

export default NewOrder;
