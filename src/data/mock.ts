export type Category = string;

export interface Product {
  id: string;
  name: string;
  brand: string;          // e.g. "Sufi Ghee", "Garam Masala"
  variant: string;        // e.g. "1000ml", "Pisa Hua · 60g", "Pack of 3"
  category: Category;
  costPrice: number;
  sellingPrice: number;
  stock: number;
}

export const CATEGORIES: Category[] = [
  "Ghee/Oils",
  "Rice",
  "Pulses",
  "Masalajaat",
  "Shampoo",
  "Oral Care",
  "Laundry",
  "Soap",
  "Besan",
  "Dishwashers",
  "Other",
];

/* ---------------- Catalog generator ---------------- */

let __id = 0;
const sku = () => `p${++__id}`;

const make = (
  brand: string,
  variant: string,
  category: Category,
): Product => ({
  id: sku(),
  name: `${brand} (${variant})`,
  brand,
  variant,
  category,
  costPrice: 0,
  sellingPrice: 0,
  stock: 0,
});

const cross = (brands: string[], variants: string[], category: Category) =>
  brands.flatMap((b) => variants.map((v) => make(b, v, category)));

// Ghee / Oils
const GHEE = cross(["Sufi", "Dalda", "Habib"], ["250ml", "500ml", "1000ml"], "Ghee/Oils");

// Rice
const RICE = cross(["Basmati", "Tota", "Sella"], ["1kg", "2kg", "3kg", "5kg"], "Rice");

// Pulses (Daal)
const DAAL = cross(["Chana", "Mash", "Moong", "Masoor"], ["500g", "1kg"], "Pulses");

// Masalajaat — each spice × {Sabat, Pisa Hua} × {60g, 125g, 250g}
const SPICES = [
  "Garam Masala",
  "Sabz Ilachi",
  "Zeera",
  "Jafal",
  "Jalwatri",
  "Badyan Khatai",
  "Longe",
  "Kali Mirch",
  "Laal Mirch",
  "White Mirch",
];
const SPICE_TYPES = ["Sabat", "Pisa Hua"];
const SPICE_WEIGHTS = ["60g", "125g", "250g"];
const MASALAJAAT: Product[] = SPICES.flatMap((s) =>
  SPICE_TYPES.flatMap((t) =>
    SPICE_WEIGHTS.map((w) => make(s, `${t} · ${w}`, "Masalajaat")),
  ),
);

// Shampoo
const SHAMPOO = cross(
  ["Sunsilk", "Pantene", "Head & Shoulders"],
  ["100ml", "200ml", "400ml"],
  "Shampoo",
);

// Oral Care
const ORAL = cross(["Colgate", "Sensodyne"], ["70g", "150g"], "Oral Care");

// Laundry
const LAUNDRY = cross(["Surf Excel", "Ariel", "Bonus"], ["500g", "1kg", "2kg"], "Laundry");

// Soap
const SOAP = cross(["Lux"], ["Single Piece", "Pack of 3"], "Soap");

// Besan
const BESAN = cross(["Besan"], ["0.5kg", "1kg", "2kg"], "Besan");

// Dishwashers — variants are flavours/types
const DISH = [
  make("Dishwasher Max", "Standard", "Dishwashers"),
  make("Dishwasher Lemon", "Standard", "Dishwashers"),
];

// Others
const OTHER = [
  make("Toothpicks", "Standard Pack", "Other"),
  make("Cornflour", "250g", "Other"),
  make("Cornflour", "500g", "Other"),
];

export const PRODUCTS: Product[] = [
  ...GHEE,
  ...RICE,
  ...DAAL,
  ...MASALAJAAT,
  ...SHAMPOO,
  ...ORAL,
  ...LAUNDRY,
  ...SOAP,
  ...BESAN,
  ...DISH,
  ...OTHER,
];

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

export const ORDERS: Order[] = [];

/** Total in PKR — no tax on bills. */
export const orderTotal = (o: Order) =>
  o.items.reduce((s, i) => s + i.price * i.qty, 0);
export const orderSubtotal = (o: Order) =>
  o.items.reduce((s, i) => s + i.price * i.qty, 0);
export const orderItemsCount = (o: Order) =>
  o.items.reduce((s, i) => s + i.qty, 0);

/** Format a number as Pakistani Rupees: "Rs. 1,234". */
export const formatPkr = (n: number) =>
  `Rs. ${Math.round(n).toLocaleString("en-PK")}`;

/** Audit log for deleted products. */
export type DeletionReason =
  | "Returning to Company"
  | "No longer selling"
  | "Expired"
  | "Other";

export interface DeletionLog {
  id: string;
  productName: string;
  category: Category;
  costPrice: number;
  sellingPrice: number;
  stock: number;
  reason: DeletionReason;
  comment: string;
  deletedAt: string; // formatted timestamp
  deletedBy: string;
}