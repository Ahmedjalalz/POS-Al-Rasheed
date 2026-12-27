export type Category = string;

export interface Product {
  id: string;
  name: string;
  brand: string;          // e.g. "Atlas Honda", "NGK", "Service"
  variant: string;        // e.g. "CD-70", "CG-125", "700ml"
  category: Category;
  costPrice: number;
  sellingPrice: number;
  stock: number;
}

export const CATEGORIES: Category[] = [
  "Engine & Piston",
  "Brakes & Clutch",
  "Chain & Sprockets",
  "Filters & Oils",
  "Electrical & Lights",
  "Tyres & Tubes",
  "Cables & Levers",
  "Body & Mirrors",
  "Bearings & Seals",
  "Other",
];

/* ---------------- Bike Spare Parts Catalog ---------------- */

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

const ENGINE = [
  make("Piston Kit", "CD-70 Std", "Engine & Piston", 850, 1100, 25),
  make("Piston Kit", "CG-125 Std", "Engine & Piston", 1250, 1600, 20),
  make("Piston Rings Set", "CD-70", "Engine & Piston", 320, 450, 40),
  make("Piston Rings Set", "CG-125", "Engine & Piston", 450, 620, 35),
  make("Timing Chain", "CD-70", "Engine & Piston", 280, 380, 30),
  make("Head Gasket Kit", "CD-70", "Engine & Piston", 180, 260, 45),
  make("Full Engine Gasket", "CG-125", "Engine & Piston", 290, 400, 30),
  make("Valve Set (In/Ex)", "CD-70", "Engine & Piston", 420, 580, 25),
];

const BRAKES = [
  make("Brake Shoe Set", "CD-70 Front/Rear", "Brakes & Clutch", 220, 320, 60),
  make("Brake Shoe Set", "CG-125 Rear", "Brakes & Clutch", 280, 400, 45),
  make("Disc Brake Pad", "YBR-125 / GS-150", "Brakes & Clutch", 450, 650, 25),
  make("Clutch Plate Set", "CD-70 (2 Pcs)", "Brakes & Clutch", 380, 520, 40),
  make("Clutch Plate Set", "CG-125 (5 Pcs)", "Brakes & Clutch", 750, 980, 30),
  make("Pressure Plate", "CD-70", "Brakes & Clutch", 260, 360, 25),
];

const CHAIN = [
  make("Chain Sprocket Kit", "CD-70 (420)", "Chain & Sprockets", 1150, 1450, 20),
  make("Chain Sprocket Kit", "CG-125 (428)", "Chain & Sprockets", 1450, 1850, 18),
  make("Drive Chain", "420H x 98L", "Chain & Sprockets", 550, 720, 30),
  make("Drive Chain", "428H x 106L", "Chain & Sprockets", 680, 880, 25),
  make("Chain Cover", "CD-70 Black", "Chain & Sprockets", 520, 700, 15),
];

const FILTERS_OILS = [
  make("Engine Oil 20W-50", "700ml", "Filters & Oils", 680, 820, 50),
  make("Engine Oil 20W-50", "1 Litre", "Filters & Oils", 920, 1100, 40),
  make("Air Filter", "CD-70", "Filters & Oils", 110, 160, 60),
  make("Air Filter", "CG-125", "Filters & Oils", 160, 240, 45),
  make("Fuel Filter", "Universal Inline", "Filters & Oils", 45, 80, 80),
];

const ELECTRICAL = [
  make("Spark Plug NGK", "CD-70 (C7HSA)", "Electrical & Lights", 260, 350, 70),
  make("Spark Plug NGK", "CG-125 (D8EA)", "Electrical & Lights", 290, 400, 60),
  make("CDI Unit", "CD-70", "Electrical & Lights", 420, 580, 25),
  make("CDI Unit", "CG-125", "Electrical & Lights", 520, 720, 20),
  make("Headlight Bulb", "12V 35/35W", "Electrical & Lights", 120, 180, 50),
  make("LED Headlight Bulb", "H4 / Universal", "Electrical & Lights", 480, 680, 25),
  make("Indicator Pair", "CD-70", "Electrical & Lights", 260, 380, 30),
  make("Dry Battery 12V", "3Ah (CD-70)", "Electrical & Lights", 1650, 2100, 12),
  make("Dry Battery 12V", "5Ah (CG-125)", "Electrical & Lights", 2150, 2700, 10),
];

const TYRES = [
  make("Rear Tyre", "2.50-17 (CD-70)", "Tyres & Tubes", 2950, 3500, 12),
  make("Front Tyre", "2.25-17 (CD-70)", "Tyres & Tubes", 2550, 3050, 12),
  make("Rear Tyre", "3.00-18 (CG-125)", "Tyres & Tubes", 3650, 4300, 10),
  make("Inner Tube", "2.50-17", "Tyres & Tubes", 420, 580, 35),
  make("Inner Tube", "3.00-18", "Tyres & Tubes", 520, 700, 30),
];

const CABLES = [
  make("Clutch Cable", "CD-70", "Cables & Levers", 95, 150, 50),
  make("Throttle / Race Cable", "CD-70", "Cables & Levers", 90, 140, 50),
  make("Front Brake Cable", "CD-70", "Cables & Levers", 110, 170, 45),
  make("Speedometer Cable", "CD-70 / CG-125", "Cables & Levers", 130, 200, 40),
  make("Clutch / Brake Lever", "Alloy Pair", "Cables & Levers", 220, 320, 30),
];

const BODY = [
  make("Side Mirror Set", "CD-70 / CG-125", "Body & Mirrors", 280, 400, 30),
  make("Fuel Tank Cap", "With Lock", "Body & Mirrors", 320, 450, 25),
  make("Footrest Rubber", "Pair", "Body & Mirrors", 110, 170, 50),
  make("Handle Grip Set", "Soft Rubber", "Body & Mirrors", 130, 200, 45),
  make("Mudguard Front", "CD-70 Chrome", "Body & Mirrors", 650, 850, 12),
];

const BEARINGS = [
  make("Wheel Bearing", "6301-2RS", "Bearings & Seals", 140, 220, 60),
  make("Wheel Bearing", "6201-2RS", "Bearings & Seals", 130, 200, 60),
  make("Front Fork Oil Seal", "Pair (CD-70)", "Bearings & Seals", 160, 250, 40),
  make("Kick Seal & Gear Seal", "Set", "Bearings & Seals", 90, 150, 50),
];

const OTHER = [
  make("Horn 12V", "Disc Type", "Other", 260, 380, 25),
  make("Puncture Repair Kit", "Tube Patches + Glue", "Other", 120, 180, 40),
  make("Chain Lube Spray", "150ml", "Other", 320, 450, 20),
];

export const PRODUCTS: Product[] = [
  ...ENGINE,
  ...BRAKES,
  ...CHAIN,
  ...FILTERS_OILS,
  ...ELECTRICAL,
  ...TYRES,
  ...CABLES,
  ...BODY,
  ...BEARINGS,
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
