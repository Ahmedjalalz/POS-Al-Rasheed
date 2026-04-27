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
  costPrice = 0,
  sellingPrice = 0,
  stock = 0,
): Product => ({
  id: sku(),
  name: `${brand} (${variant})`,
  brand,
  variant,
  category,
  costPrice,
  sellingPrice,
  stock,
});

/** Build a brand × [variant, cost, sell, stock] cross. */
const priced = (
  brands: string[],
  rows: Array<[variant: string, cost: number, sell: number, stock: number]>,
  category: Category,
) =>
  brands.flatMap((b) => rows.map(([v, c, s, k]) => make(b, v, category, c, s, k)));

// Ghee / Oils — Sufi/Dalda/Habib × 250/500/1000ml @ 145/290/580 cost · 160/320/640 sell · 50 stock
const GHEE = priced(
  ["Sufi", "Dalda", "Habib"],
  [
    ["250ml", 145, 160, 50],
    ["500ml", 290, 320, 50],
    ["1000ml", 580, 640, 50],
  ],
  "Ghee/Oils",
);

// Rice — Basmati/Tota/Sella × 1/2/3/5kg @ 320/kg cost · 350/kg sell · 100 stock
const RICE = priced(
  ["Basmati", "Tota", "Sella"],
  [
    ["1kg", 320, 350, 100],
    ["2kg", 640, 700, 100],
    ["3kg", 960, 1050, 100],
    ["5kg", 1600, 1750, 100],
  ],
  "Rice",
);

// Pulses — Chana/Mash/Moong/Masoor × 500g/1kg @ 140/280 cost · 160/310 sell · 40 stock
const DAAL = priced(
  ["Chana", "Mash", "Moong", "Masoor"],
  [
    ["500g", 140, 160, 40],
    ["1kg", 280, 310, 40],
  ],
  "Pulses",
);

// Masalajaat — Garam Masala/Sabz Ilachi/Zeera and Mirches × Sabat/Pisa Hua × 60/125/250g
// Garam group: 90/180/350 cost · 110/220/420 sell · 30
// Mirch group:  80/160/310 cost · 100/200/380 sell · 30
const SPICE_WEIGHTS: Array<[string, number, number, number, number, number]> = [
  // [weight, costGaram, sellGaram, costMirch, sellMirch, stock]
  ["60g", 90, 110, 80, 100, 30],
  ["125g", 180, 220, 160, 200, 30],
  ["250g", 350, 420, 310, 380, 30],
];
const SPICE_TYPES = ["Sabat", "Pisa Hua"];
const GARAM = ["Garam Masala", "Sabz Ilachi", "Zeera"];
const MIRCH = ["Kali Mirch", "Laal Mirch", "White Mirch"];
const MASALAJAAT: Product[] = [
  ...GARAM.flatMap((s) =>
    SPICE_TYPES.flatMap((t) =>
      SPICE_WEIGHTS.map(([w, c, sell, , , k]) =>
        make(s, `${t} · ${w}`, "Masalajaat", c, sell, k),
      ),
    ),
  ),
  ...MIRCH.flatMap((s) =>
    SPICE_TYPES.flatMap((t) =>
      SPICE_WEIGHTS.map(([w, , , c, sell, k]) =>
        make(s, `${t} · ${w}`, "Masalajaat", c, sell, k),
      ),
    ),
  ),
];

// Shampoo — Sunsilk/Pantene/H&S × 100/200/400ml @ 210/410/780 cost · 250/480/850 sell · 25
const SHAMPOO = priced(
  ["Sunsilk", "Pantene", "Head & Shoulders"],
  [
    ["100ml", 210, 250, 25],
    ["200ml", 410, 480, 25],
    ["400ml", 780, 850, 25],
  ],
  "Shampoo",
);

// Oral Care — kept (no price provided in latest table; reasonable PK rates)
const ORAL = priced(
  ["Colgate", "Sensodyne"],
  [
    ["70g", 130, 160, 30],
    ["150g", 260, 310, 30],
  ],
  "Oral Care",
);

// Laundry — Surf Excel/Ariel/Bonus × 500g/1kg/2kg @ 190/370/720 cost · 220/410/800 sell · 20
const LAUNDRY = priced(
  ["Surf Excel", "Ariel", "Bonus"],
  [
    ["500g", 190, 220, 20],
    ["1kg", 370, 410, 20],
    ["2kg", 720, 800, 20],
  ],
  "Laundry",
);

// Soap — Lux × Single/3-Pack @ 110/310 cost · 130/350 sell · 60
const SOAP = [
  make("Lux", "Single Piece", "Soap", 110, 130, 60),
  make("Lux", "Pack of 3", "Soap", 310, 350, 60),
];

// Besan — 0.5/1/2kg @ 110/210/410 cost · 130/240/460 sell · 50
const BESAN = priced(
  ["Besan"],
  [
    ["0.5kg", 110, 130, 50],
    ["1kg", 210, 240, 50],
    ["2kg", 410, 460, 50],
  ],
  "Besan",
);

// Dishwashers — variants are flavours/types
const DISH = [
  make("Dishwasher Max", "Standard", "Dishwashers", 0, 0, 0),
  make("Dishwasher Lemon", "Standard", "Dishwashers", 0, 0, 0),
];

// Others
const OTHER = [
  make("Toothpicks", "Standard Pack", "Other", 0, 0, 0),
  make("Cornflour", "250g", "Other", 0, 0, 0),
  make("Cornflour", "500g", "Other", 0, 0, 0),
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

export type PaymentMethod = "Cash" | "Card" | "Bank Transfer";

export interface OrderLine {
  productId: string;
  name: string;
  price: number;
  qty: number;
  /** True if this line was returned (qty refunded back to stock). */
  returned?: boolean;
}

export interface Order {
  id: string;
  date: string;
  employee: string;
  items: OrderLine[];
  status: "completed";
  payment: PaymentMethod;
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