import { useState } from "react";
import { Eye, ShoppingBag, DollarSign, TrendingUp } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { orderItemsCount, orderTotal, type Order } from "@/data/mock";
import { useInventoryStore } from "@/stores/inventoryStore";
import OrderDetailsModal from "@/components/OrderDetailsModal";

const Orders = () => {
  const [active, setActive] = useState<Order | null>(null);
  const ORDERS = useInventoryStore((s) => s.orders);

  const totalRevenue = ORDERS.reduce((s, o) => s + orderTotal(o), 0);
  const avg = ORDERS.length > 0 ? totalRevenue / ORDERS.length : 0;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto">
      <PageHeader title="Orders" subtitle="Track sales history and performance." />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-6">
        <Stat icon={ShoppingBag} label="Total Orders" value={ORDERS.length.toString()} />
        <Stat icon={DollarSign} label="Total Revenue" value={`$${totalRevenue.toFixed(2)}`} />
        <Stat icon={TrendingUp} label="Avg. Order Value" value={`$${avg.toFixed(2)}`} />
      </div>

      {/* Desktop / tablet table */}
      <div className="hidden md:block rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[760px]">
          <thead className="bg-background/40 border-b border-border">
            <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
              <th className="px-5 py-3 font-medium">Order ID</th>
              <th className="px-5 py-3 font-medium">Date & Time</th>
              <th className="px-5 py-3 font-medium">Items</th>
              <th className="px-5 py-3 font-medium">Employee</th>
              <th className="px-5 py-3 font-medium">Total</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {ORDERS.map((o) => (
              <tr key={o.id} className="border-b border-border/60 last:border-0 hover:bg-surface/40 transition-colors">
                <td className="px-5 py-4 font-mono text-primary">{o.id}</td>
                <td className="px-5 py-4 text-muted-foreground">{o.date}</td>
                <td className="px-5 py-4">{orderItemsCount(o)}</td>
                <td className="px-5 py-4">{o.employee}</td>
                <td className="px-5 py-4 font-semibold">${orderTotal(o).toFixed(2)}</td>
                <td className="px-5 py-4">
                  <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset bg-success/15 text-success ring-success/30 capitalize">
                    {o.status}
                  </span>
                </td>
                <td className="px-5 py-4 text-right">
                  <button
                    onClick={() => setActive(o)}
                    className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-surface hover:text-foreground transition-colors"
                  >
                    <Eye className="h-4 w-4" /> View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      {/* Mobile card list */}
      <div className="md:hidden space-y-3">
        {ORDERS.map((o) => (
          <div key={o.id} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-primary text-sm">{o.id}</span>
              <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset bg-success/15 text-success ring-success/30 capitalize">
                {o.status}
              </span>
            </div>
            <div className="mt-1 text-xs text-muted-foreground">{o.date}</div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
              <div>
                <div className="text-muted-foreground">Items</div>
                <div className="font-medium text-sm">{orderItemsCount(o)}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Employee</div>
                <div className="font-medium text-sm truncate">{o.employee}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Total</div>
                <div className="font-semibold text-sm">${orderTotal(o).toFixed(2)}</div>
              </div>
            </div>
            <button
              onClick={() => setActive(o)}
              className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-border px-2.5 py-2 text-xs font-medium text-muted-foreground hover:bg-surface hover:text-foreground transition-colors"
            >
              <Eye className="h-4 w-4" /> View
            </button>
          </div>
        ))}
      </div>

      <OrderDetailsModal order={active} onClose={() => setActive(null)} />
    </div>
  );
};

const Stat = ({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) => (
  <div className="stat-card">
    <div className="flex items-center justify-between">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="h-9 w-9 rounded-lg bg-primary/15 text-primary grid place-items-center ring-1 ring-primary/20">
        <Icon className="h-4 w-4" />
      </div>
    </div>
    <div className="mt-3 text-3xl font-bold tracking-tight">{value}</div>
  </div>
);

export default Orders;