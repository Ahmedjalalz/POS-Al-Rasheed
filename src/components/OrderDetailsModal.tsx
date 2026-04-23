import { X, Printer } from "lucide-react";
import { useEffect } from "react";
import { orderItemsCount, orderSubtotal, type Order } from "@/data/mock";

interface Props {
  order: Order | null;
  onClose: () => void;
}

const OrderDetailsModal = ({ order, onClose }: Props) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!order) return null;
  const subtotal = orderSubtotal(order);
  const tax = subtotal * 0.1;
  const total = subtotal + tax;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/70 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-xl border border-border bg-card shadow-2xl animate-scale-in"
      >
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-border sticky top-0 bg-card z-10">
          <h3 className="text-base sm:text-lg font-semibold truncate">
            Order Details — <span className="font-mono text-primary">{order.id}</span>
          </h3>
          <button
            onClick={onClose}
            aria-label="Close"
            className="h-8 w-8 shrink-0 grid place-items-center rounded-md text-muted-foreground hover:bg-surface hover:text-foreground transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-4 sm:px-6 py-5 space-y-5">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <Info label="Date & Time" value={order.date} />
            <Info label="Employee" value={order.employee} />
            <Info
              label="Status"
              value={
                <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset bg-success/15 text-success ring-success/30 capitalize">
                  {order.status}
                </span>
              }
            />
            <Info label="Items" value={orderItemsCount(order).toString()} />
          </div>

          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Items</div>
            <div className="rounded-lg border border-border divide-y divide-border/60">
              {order.items.map((i) => (
                <div key={i.productId} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{i.name}</div>
                    <div className="text-xs text-muted-foreground">
                      ${i.price.toFixed(2)} × {i.qty}
                    </div>
                  </div>
                  <div className="font-semibold shrink-0">${(i.price * i.qty).toFixed(2)}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-border pt-4">
            <Row label="Subtotal" value={`$${subtotal.toFixed(2)}`} />
            <Row label="Tax (10%)" value={`$${tax.toFixed(2)}`} />
            <div className="flex items-baseline justify-between pt-2 border-t border-border">
              <span className="text-sm text-muted-foreground">Total</span>
              <span className="text-2xl font-bold text-primary">${total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div className="px-4 sm:px-6 py-4 border-t border-border flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-2 sticky bottom-0 bg-card">
          <button className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-surface hover:text-foreground transition-colors">
            <Printer className="h-4 w-4" /> Print Receipt
          </button>
          <button
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-glow transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

const Info = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="min-w-0">
    <div className="text-xs text-muted-foreground mb-1">{label}</div>
    <div className="font-medium truncate">{value}</div>
  </div>
);

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-center justify-between text-sm">
    <span className="text-muted-foreground">{label}</span>
    <span className="font-medium">{value}</span>
  </div>
);

export default OrderDetailsModal;