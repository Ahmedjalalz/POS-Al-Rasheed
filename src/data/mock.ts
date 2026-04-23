export type Category = "Dairy" | "Bakery" | "Fruits" | "Meat" | "Grains" | "Oils";

export interface Product {
  id: string;
  name: string;
  category: Category;
  costPrice: number;
  sellingPrice: number;
  stock: number;
}

export const PRODUCTS: Product[] = [
  { id: "p1", name: "Organic Milk", category: "Dairy", costPrice: 2.5, sellingPrice: 3.99, stock: 45 },
  { id: "p2", name: "Greek Yogurt", category: "Dairy", costPrice: 1.8, sellingPrice: 2.99, stock: 28 },
  { id: "p3", name: "Sourdough Bread", category: "Bakery", costPrice: 2.2, sellingPrice: 4.49, stock: 18 },
  { id: "p4", name: "Croissant", category: "Bakery", costPrice: 0.9, sellingPrice: 2.25, stock: 32 },
  { id: "p5", name: "Bananas (1kg)", category: "Fruits", costPrice: 0.7, sellingPrice: 1.49, stock: 60 },
  { id: "p6", name: "Red Apples (1kg)", category: "Fruits", costPrice: 1.1, sellingPrice: 2.49, stock: 24 },
  { id: "p7", name: "Chicken Breast", category: "Meat", costPrice: 5.5, sellingPrice: 8.99, stock: 12 },
  { id: "p8", name: "Ground Beef", category: "Meat", costPrice: 6.2, sellingPrice: 9.99, stock: 9 },
  { id: "p9", name: "Basmati Rice", category: "Grains", costPrice: 4.0, sellingPrice: 6.49, stock: 5 },
  { id: "p10", name: "Quinoa", category: "Grains", costPrice: 5.5, sellingPrice: 7.99, stock: 14 },
  { id: "p11", name: "Olive Oil 500ml", category: "Oils", costPrice: 6.0, sellingPrice: 9.49, stock: 22 },
  { id: "p12", name: "Sunflower Oil 1L", category: "Oils", costPrice: 3.2, sellingPrice: 5.49, stock: 30 },
];

export const CATEGORIES: Category[] = ["Dairy", "Bakery", "Fruits", "Meat", "Grains", "Oils"];

export interface OrderLine {
  productId: string;
  name: string;
  price: number;
  qty: number;
}

export interface Order {
  id: string;
  date: string;
  employee: string;
  items: OrderLine[];
  status: "completed";
}

export const ORDERS: Order[] = [
  {
    id: "ORD-001",
    date: "Jan 28, 2025 · 10:24 AM",
    employee: "John Doe",
    status: "completed",
    items: [
      { productId: "p1", name: "Organic Milk", price: 3.99, qty: 1 },
      { productId: "p4", name: "Croissant", price: 2.25, qty: 2 },
    ],
  },
  {
    id: "ORD-002",
    date: "Jan 27, 2025 · 02:11 PM",
    employee: "Employee",
    status: "completed",
    items: [
      { productId: "p11", name: "Olive Oil 500ml", price: 9.49, qty: 1 },
      { productId: "p5", name: "Bananas (1kg)", price: 1.49, qty: 4 },
    ],
  },
  {
    id: "ORD-003",
    date: "Jan 26, 2025 · 06:45 PM",
    employee: "Jane Smith",
    status: "completed",
    items: [
      { productId: "p7", name: "Chicken Breast", price: 8.99, qty: 2 },
      { productId: "p3", name: "Sourdough Bread", price: 4.49, qty: 1 },
    ],
  },
];

export const orderTotal = (o: Order) => o.items.reduce((s, i) => s + i.price * i.qty, 0) * 1.1;
export const orderSubtotal = (o: Order) => o.items.reduce((s, i) => s + i.price * i.qty, 0);
export const orderItemsCount = (o: Order) => o.items.reduce((s, i) => s + i.qty, 0);