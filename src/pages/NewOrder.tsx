import { useMemo, useState } from "react";
import { Search, Minus, Plus, Trash2, ShoppingCart, CheckCircle2 } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { CATEGORIES, PRODUCTS, type Category } from "@/data/mock";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Filter = "All" | Category;
interface CartItem { id: string; name: string; price: number; qty: number; }

const NewOrder = () => {
  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);

  const products = useMemo(
    () =>
      PRODUCTS.filter((p) => (filter === "All" ? true : p.category === filter)).filter((p) =>
        p.name.toLowerCase().includes(query.toLowerCase()),
      ),
    [filter, query],
  );

  const add = (id: string) => {
    const p = PRODUCTS.find((x) => x.id === id)!;
    setCart((c) => {
      const ex = c.find((i) => i.id === id);
      if (ex) return c.map((i) => (i.id === id ? { ...i, qty: Math.min(i.qty + 1, p.stock) } : i));
      return [...c, { id: p.id, name: p.name, price: p.sellingPrice, qty: 1 }];
    });
  };
  const dec = (id: string) =>
    setCart((c) => c.flatMap((i) => (i.id === id ? (i.qty <= 1 ? [] : [{ ...i, qty: i.qty - 1 }]) : [i])));
  const remove = (id: string) => setCart((c) => c.filter((i) => i.id !== id));

  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const tax = subtotal * 0.1;
  const total = subtotal + tax;

  const qtyOf = (id: string) => cart.find((i) => i.id === id)?.qty ?? 0;

  const complete = () => {
    toast.success("Order completed", { description: `Total $${total.toFixed(2)}` });
    setCart([]);
  };

  return (
    <div className="p-8 max-w-[1500px] mx-auto">
      <PageHeader title="New Order" subtitle="Build a customer order from your inventory." />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6">
        {/* Products */}
        <div>
          <div className="space-y-4 mb-5">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search products..."
                className="w-full rounded-lg bg-input border border-border pl-10 pr-3 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {(["All", ...CATEGORIES] as Filter[]).map((c) => (
                <button key={c} onClick={() => setFilter(c)} className={cn("chip", filter === c && "chip-active")}>
                  {c === "All" ? "All Products" : c}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
            {products.map((p) => {
              const q = qtyOf(p.id);
              const out = p.stock <= 0;
              return (
                <button
                  key={p.id}
                  onClick={() => !out && add(p.id)}
                  disabled={out}
                  className={cn(
                    "relative text-left rounded-xl border border-border bg-card p-4 transition-all",
                    "hover:border-primary/60 hover:shadow-[0_0_0_1px_hsl(var(--primary)/0.5),0_8px_24px_-12px_hsl(var(--primary)/0.4)]",
                    "focus:outline-none focus:ring-2 focus:ring-primary/40",
                    out && "opacity-50 cursor-not-allowed",
                  )}
                >
                  {q > 0 && (
                    <span className="absolute top-2.5 right-2.5 h-6 min-w-[24px] px-1.5 grid place-items-center rounded-full bg-primary text-primary-foreground text-xs font-bold animate-scale-in">
                      {q}
                    </span>
                  )}
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{p.category}</div>
                  <div className="font-semibold mt-1 leading-snug">{p.name}</div>
                  <div className="mt-3 flex items-baseline justify-between">
                    <span className="text-primary font-bold text-lg">${p.sellingPrice.toFixed(2)}</span>
                    <span className="text-xs text-muted-foreground">{p.stock} left</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cart */}
        <aside className="lg:sticky lg:top-6 self-start rounded-xl border border-border bg-card flex flex-col max-h-[calc(100vh-3rem)]">
          <div className="px-5 py-4 border-b border-border flex items-center gap-2">
            <ShoppingCart className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Current Order</h2>
            <span className="ml-auto text-xs text-muted-foreground">{cart.reduce((s, i) => s + i.qty, 0)} items</span>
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
                    <div className="text-xs text-muted-foreground">${i.price.toFixed(2)} each</div>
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
                  <div className="font-semibold">${(i.price * i.qty).toFixed(2)}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-border p-5 space-y-2.5">
            <Row label="Subtotal" value={`$${subtotal.toFixed(2)}`} />
            <Row label="Tax (10%)" value={`$${tax.toFixed(2)}`} />
            <div className="flex items-baseline justify-between pt-2 border-t border-border">
              <span className="text-sm text-muted-foreground">Total</span>
              <span className="text-2xl font-bold text-primary">${total.toFixed(2)}</span>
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
    </div>
  );
};

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-center justify-between text-sm">
    <span className="text-muted-foreground">{label}</span>
    <span className="font-medium">{value}</span>
  </div>
);

export default NewOrder;