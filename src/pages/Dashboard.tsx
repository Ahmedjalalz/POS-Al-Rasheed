import PageHeader from "@/components/PageHeader";
import { Package, ShoppingBag, DollarSign, AlertTriangle } from "lucide-react";
import { ORDERS, PRODUCTS, orderTotal } from "@/data/mock";

const Dashboard = () => {
  const lowStock = PRODUCTS.filter((p) => p.stock <= 10);
  const revenue = ORDERS.reduce((s, o) => s + orderTotal(o), 0);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto">
      <PageHeader title="Dashboard" subtitle="Welcome back. Here's a snapshot of your store." />

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <Stat icon={Package} label="Products" value={PRODUCTS.length.toString()} />
        <Stat icon={ShoppingBag} label="Orders" value={ORDERS.length.toString()} />
        <Stat icon={DollarSign} label="Revenue" value={`$${revenue.toFixed(2)}`} />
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

export default Dashboard;