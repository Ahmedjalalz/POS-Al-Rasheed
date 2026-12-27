import { useMemo } from "react";
import { Wallet, TrendingUp, Receipt as ReceiptIcon } from "lucide-react";
import { Navigate } from "react-router-dom";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import PageHeader from "@/components/PageHeader";
import { formatPkr, orderTotal } from "@/data/mock";
import { useInventoryStore } from "@/stores/inventoryStore";

const PAYMENT_COLORS: Record<string, string> = {
  Cash: "hsl(var(--primary))",
  Online: "hsl(var(--success))",
};

const Reports = () => {
  const role = useInventoryStore((s) => s.role);
  const orders = useInventoryStore((s) => s.orders);

  // KPIs
  const gross = orders.reduce((s, o) => s + orderTotal(o), 0);
  const refunds = orders.reduce(
    (sum, o) =>
      sum +
      o.items
        .filter((i) => i.returned)
        .reduce((s, i) => s + i.price * i.qty, 0),
    0,
  );
  const net = gross - refunds;

  // Payment distribution
  const paymentData = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of orders) {
      const total = orderTotal(o);
      const refundLine = o.items
        .filter((i) => i.returned)
        .reduce((s, i) => s + i.price * i.qty, 0);
      const method = o.payment === "Cash" ? "Cash" : "Online";
      map.set(method, (map.get(method) ?? 0) + (total - refundLine));
    }
    if (map.size === 0) map.set("Cash", 0);
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [orders]);

  // 7-day sales trend
  const trendData = useMemo(() => {
    const days: { label: string; key: string; total: number }[] = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toDateString();
      days.push({
        label: d.toLocaleDateString("en-US", { weekday: "short" }),
        key,
        total: 0,
      });
    }
    for (const o of orders) {
      const od = new Date(o.date);
      const key = isNaN(od.getTime()) ? null : od.toDateString();
      const bucket = days.find((d) => d.key === key);
      if (bucket) {
        const refundLine = o.items
          .filter((i) => i.returned)
          .reduce((s, i) => s + i.price * i.qty, 0);
        bucket.total += orderTotal(o) - refundLine;
      }
    }
    return days.map((d) => ({ day: d.label, total: d.total }));
  }, [orders]);

  if (role !== "owner") return <Navigate to="/new-order" replace />;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto">
      <PageHeader title="Reports" subtitle="Owner-only sales analytics and trends." />

      {/* KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-6">
        <Kpi icon={Wallet} label="Gross Sales" value={formatPkr(gross)} accent="primary" />
        <Kpi icon={TrendingUp} label="Net Total" value={formatPkr(net)} accent="success" />
        <Kpi icon={ReceiptIcon} label="Taxes" value={formatPkr(0)} accent="muted" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-4 sm:gap-6">
        {/* Payment pie */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold mb-1">Payment Methods</h2>
          <p className="text-xs text-muted-foreground mb-4">Net distribution by tender type.</p>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={paymentData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={50}
                  outerRadius={90}
                  paddingAngle={2}
                  stroke="hsl(var(--card))"
                  strokeWidth={2}
                >
                  {paymentData.map((d) => (
                    <Cell key={d.name} fill={PAYMENT_COLORS[d.name] ?? "hsl(var(--muted))"} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v: number) => formatPkr(v)}
                  contentStyle={{
                    background: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 8,
                    color: "hsl(var(--popover-foreground))",
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-4 space-y-1.5">
            {paymentData.map((d) => (
              <li key={d.name} className="flex items-center justify-between text-sm">
                <span className="inline-flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: PAYMENT_COLORS[d.name] ?? "hsl(var(--muted))" }}
                  />
                  {d.name}
                </span>
                <span className="font-medium">{formatPkr(d.value)}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Sales trend */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold mb-1">Sales Trend</h2>
          <p className="text-xs text-muted-foreground mb-4">Last 7 days, net of returns.</p>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData}>
                <XAxis
                  dataKey="day"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  width={50}
                />
                <Tooltip
                  cursor={{ fill: "hsl(var(--muted) / 0.4)" }}
                  formatter={(v: number) => formatPkr(v)}
                  contentStyle={{
                    background: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 8,
                    color: "hsl(var(--popover-foreground))",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="total" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

const Kpi = ({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  accent: "primary" | "success" | "muted";
}) => {
  const cls =
    accent === "primary"
      ? "bg-primary/15 text-primary ring-primary/20"
      : accent === "success"
      ? "bg-success/15 text-success ring-success/20"
      : "bg-muted text-muted-foreground ring-border";
  return (
    <div className="stat-card">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <div className={`h-9 w-9 shrink-0 rounded-lg grid place-items-center ring-1 ${cls}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight break-words">{value}</div>
    </div>
  );
};

export default Reports;