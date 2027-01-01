import { create } from "zustand";
import { persist, createJSONStorage, type StateStorage } from "zustand/middleware";
import {
  CATEGORIES,
  ORDERS,
  PRODUCTS,
  type Category,
  type DeletionLog,
  type DeletionReason,
  type Order,
  type OrderLine,
  type PaymentMethod,
  type Product,
} from "@/data/mock";

export type Role = "owner" | "employee" | null;
export type Theme = "dark" | "light";

/** Maps a short code (e.g. "1") to a productId for instant billing. */
export interface Shortcut {
  code: string;
  productId: string;
}

interface InventoryState {
  products: Product[];
  categories: Category[];
  orders: Order[];
  deletions: DeletionLog[];
  /** Map of code → productId for fast type-to-add. */
  shortcuts: Shortcut[];
  /** Custom order of product ids on the New Order page. */
  sortOrder: string[];
  theme: Theme;
  setTheme: (t: Theme) => void;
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
  completeOrder: (
    items: OrderLine[],
    employee?: string,
    payment?: PaymentMethod,
    customerName?: string,
  ) => void;
  /** Return one unit of a line; restocks and marks the line as returned when fully refunded. */
  returnOrderItem: (orderId: string, productId: string) => void;
  upsertShortcut: (code: string, productId: string) => void;
  removeShortcut: (code: string) => void;
  setSortOrder: (ids: string[]) => void;
}

const desktopAwareStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    if (window.desktopAPI?.isDesktop) {
      const existing = await window.desktopAPI.readStore();
      if (existing !== null) return existing;
      // One-time migration from browser localStorage if present
      const legacy = localStorage.getItem(name) ?? localStorage.getItem("billsstore.v1");
      if (legacy) {
        await window.desktopAPI.writeStore(legacy);
      }
      return legacy;
    }
    return localStorage.getItem(name) ?? localStorage.getItem("billsstore.v1");
  },
  setItem: async (name: string, value: string): Promise<void> => {
    if (window.desktopAPI?.isDesktop) {
      await window.desktopAPI.writeStore(value);
    } else {
      localStorage.setItem(name, value);
    }
  },
  removeItem: async (name: string): Promise<void> => {
    if (!window.desktopAPI?.isDesktop) {
      localStorage.removeItem(name);
    }
  },
};

export const useInventoryStore = create<InventoryState>()(
  persist(
    (set) => ({
      products: PRODUCTS,
      categories: [...CATEGORIES],
      orders: [...ORDERS],
      deletions: [],
      shortcuts: [],
      sortOrder: [],
      theme: "dark",
      setTheme: (t) => set({ theme: t }),
      authed: true,
      setAuthed: (v) => set({ authed: v }),
      role: "owner",
      setRole: (r) => set({ role: r }),
      appAuthed: true,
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
  completeOrder: (items, employee = "Employee", payment = "Cash", customerName) =>
    set((s) => {
      const now = new Date();
      const dateStr = now.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      const trimmedCustomer = customerName?.trim();
      const newOrder: Order = {
        id: `ORD-${String(s.orders.length + 1).padStart(3, "0")}`,
        date: dateStr,
        employee,
        ...(trimmedCustomer ? { customerName: trimmedCustomer } : {}),
        status: "completed",
        items,
        payment,
      };
      const products = s.products.map((p) => {
        const sold = items.find((i) => i.productId === p.id);
        return sold ? { ...p, stock: Math.max(0, p.stock - sold.qty) } : p;
      });
      return { orders: [newOrder, ...s.orders], products };
    }),
      returnOrderItem: (orderId, productId) =>
        set((s) => {
          const orders = s.orders.map((o) => {
            if (o.id !== orderId) return o;
            return {
              ...o,
              items: o.items.map((i) =>
                i.productId === productId && !i.returned
                  ? { ...i, returned: true }
                  : i,
              ),
            };
          });
          const line = s.orders
            .find((o) => o.id === orderId)
            ?.items.find((i) => i.productId === productId);
          const products = line && !line.returned
            ? s.products.map((p) =>
                p.id === productId ? { ...p, stock: p.stock + line.qty } : p,
              )
            : s.products;
          return { orders, products };
        }),
      upsertShortcut: (code, productId) =>
        set((s) => {
          const c = code.trim();
          if (!c) return s;
          const filtered = s.shortcuts.filter((x) => x.code !== c);
          return { shortcuts: [{ code: c, productId }, ...filtered] };
        }),
      removeShortcut: (code) =>
        set((s) => ({ shortcuts: s.shortcuts.filter((x) => x.code !== code) })),
      setSortOrder: (ids) => set({ sortOrder: ids }),
    }),
    {
      name: "alrashid-pos.v1",
      storage: createJSONStorage(() => desktopAwareStorage),
      partialize: (s) => ({
        products: s.products,
        categories: s.categories,
        orders: s.orders,
        deletions: s.deletions,
        shortcuts: s.shortcuts,
        sortOrder: s.sortOrder,
        theme: s.theme,
      }),
      version: 2,
      migrate: (persisted: unknown) => {
        const p = (persisted as Partial<InventoryState>) ?? {};
        return {
          ...p,
          orders: (p.orders ?? []).map((o: Order) => ({
            ...o,
            payment: !o.payment || o.payment === "Cash" ? "Cash" : "Online",
            items: (o.items ?? []).map((i) => ({ ...i, returned: i.returned ?? false })),
          })),
          shortcuts: p.shortcuts ?? [],
          sortOrder: p.sortOrder ?? [],
          theme: p.theme ?? "dark",
        } as Partial<InventoryState> as InventoryState;
      },
    },
  ),
);
