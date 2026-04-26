import { create } from "zustand";
import {
  CATEGORIES,
  ORDERS,
  PRODUCTS,
  type Category,
  type DeletionLog,
  type DeletionReason,
  type Order,
  type OrderLine,
  type Product,
} from "@/data/mock";

export type Role = "owner" | "employee" | null;

interface InventoryState {
  products: Product[];
  categories: Category[];
  orders: Order[];
  deletions: DeletionLog[];
  /** Owner-password gate (legacy `authed`) — true once Owner password verified this session. */
  authed: boolean;
  setAuthed: (v: boolean) => void;
  /** Logged-in role from the entry login screen. */
  role: Role;
  setRole: (r: Role) => void;
  appAuthed: boolean;
  setAppAuthed: (v: boolean) => void;
  profitUnlocked: boolean;
  setProfitUnlocked: (v: boolean) => void;
  addProduct: (p: Omit<Product, "id">) => void;
  updateProduct: (id: string, patch: Partial<Omit<Product, "id">>) => void;
  deleteProduct: (
    id: string,
    info: { reason: DeletionReason; comment: string; deletedBy: string },
  ) => void;
  addCategory: (name: string) => void;
  completeOrder: (items: OrderLine[], employee?: string) => void;
}

export const useInventoryStore = create<InventoryState>((set) => ({
  products: PRODUCTS,
  categories: [...CATEGORIES],
  orders: [...ORDERS],
  deletions: [],
  authed: false,
  setAuthed: (v) => set({ authed: v }),
  role: null,
  setRole: (r) => set({ role: r }),
  appAuthed: false,
  setAppAuthed: (v) => set({ appAuthed: v }),
  profitUnlocked: false,
  setProfitUnlocked: (v) => set({ profitUnlocked: v }),
  addProduct: (p) =>
    set((s) => ({ products: [{ ...p, id: `p${Date.now()}` }, ...s.products] })),
  updateProduct: (id, patch) =>
    set((s) => ({
      products: s.products.map((x) => (x.id === id ? { ...x, ...patch } : x)),
    })),
  deleteProduct: (id, info) =>
    set((s) => {
      const target = s.products.find((p) => p.id === id);
      if (!target) return s;
      const log: DeletionLog = {
        id: `del-${Date.now()}`,
        productName: target.name,
        category: target.category,
        costPrice: target.costPrice,
        sellingPrice: target.sellingPrice,
        stock: target.stock,
        reason: info.reason,
        comment: info.comment,
        deletedBy: info.deletedBy,
        deletedAt: new Date().toLocaleString("en-PK", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      return {
        products: s.products.filter((p) => p.id !== id),
        deletions: [log, ...s.deletions],
      };
    }),
  addCategory: (name) =>
    set((s) =>
      s.categories.includes(name) ? s : { categories: [...s.categories, name] },
    ),
  completeOrder: (items, employee = "Employee") =>
    set((s) => {
      const now = new Date();
      const dateStr = now.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      const newOrder: Order = {
        id: `ORD-${String(s.orders.length + 1).padStart(3, "0")}`,
        date: dateStr,
        employee,
        status: "completed",
        items,
      };
      const products = s.products.map((p) => {
        const sold = items.find((i) => i.productId === p.id);
        return sold ? { ...p, stock: Math.max(0, p.stock - sold.qty) } : p;
      });
      return { orders: [newOrder, ...s.orders], products };
    }),
}));
