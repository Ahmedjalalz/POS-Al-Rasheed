import { create } from "zustand";
import { CATEGORIES, PRODUCTS, type Category, type Product } from "@/data/mock";

interface InventoryState {
  products: Product[];
  categories: Category[];
  authed: boolean;
  setAuthed: (v: boolean) => void;
  appAuthed: boolean;
  setAppAuthed: (v: boolean) => void;
  addProduct: (p: Omit<Product, "id">) => void;
  updateProduct: (id: string, patch: Partial<Omit<Product, "id">>) => void;
  addCategory: (name: string) => void;
}

export const useInventoryStore = create<InventoryState>((set) => ({
  products: PRODUCTS,
  categories: [...CATEGORIES],
  authed: false,
  setAuthed: (v) => set({ authed: v }),
  appAuthed: false,
  setAppAuthed: (v) => set({ appAuthed: v }),
  addProduct: (p) =>
    set((s) => ({ products: [{ ...p, id: `p${Date.now()}` }, ...s.products] })),
  updateProduct: (id, patch) =>
    set((s) => ({
      products: s.products.map((x) => (x.id === id ? { ...x, ...patch } : x)),
    })),
  addCategory: (name) =>
    set((s) =>
      s.categories.includes(name) ? s : { categories: [...s.categories, name] },
    ),
}));
