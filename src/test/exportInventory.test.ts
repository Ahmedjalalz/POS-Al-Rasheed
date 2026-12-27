import { describe, it, expect } from "vitest";
import { formatInventoryCsv, formatInventoryJson } from "@/lib/exportInventory";
import type { Product } from "@/data/mock";

const SAMPLE_PRODUCTS: Product[] = [
  {
    id: "p1",
    name: "Piston Kit (CD-70 Std)",
    brand: "Piston Kit",
    variant: "CD-70 Std",
    category: "Engine & Piston",
    costPrice: 850,
    sellingPrice: 1100,
    stock: 25,
  },
  {
    id: "p2",
    name: 'Brake Pad, "Pro" (YBR-125)',
    brand: 'Brake Pad, "Pro"',
    variant: "YBR-125",
    category: "Brakes & Clutch",
    costPrice: 450,
    sellingPrice: 650,
    stock: 10,
  },
];

describe("exportInventory", () => {
  it("formats CSV with UTF-8 BOM, headers, calculated stock values, and RFC 4180 escaping", () => {
    const csv = formatInventoryCsv(SAMPLE_PRODUCTS);
    expect(csv.startsWith("\uFEFF")).toBe(true);

    const lines = csv.slice(1).split("\r\n");
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe(
      "ID,Product Name,Brand,Variant,Category,Cost Price (PKR),Selling Price (PKR),Stock,Stock Value (Cost),Stock Value (Retail)",
    );
    expect(lines[1]).toBe(
      "p1,Piston Kit (CD-70 Std),Piston Kit,CD-70 Std,Engine & Piston,850,1100,25,21250,27500",
    );
    expect(lines[2]).toBe(
      'p2,"Brake Pad, ""Pro"" (YBR-125)","Brake Pad, ""Pro""",YBR-125,Brakes & Clutch,450,650,10,4500,6500',
    );
  });

  it("formats JSON with summary totals and products list", () => {
    const raw = formatInventoryJson(SAMPLE_PRODUCTS);
    const parsed = JSON.parse(raw);

    expect(parsed.totalItems).toBe(2);
    expect(parsed.totalUnits).toBe(35);
    expect(parsed.totalCostValue).toBe(25750);
    expect(parsed.totalRetailValue).toBe(34000);
    expect(parsed.products).toHaveLength(2);
    expect(typeof parsed.exportedAt).toBe("string");
  });

  it("handles an empty product list", () => {
    const csv = formatInventoryCsv([]);
    expect(csv.slice(1).split("\r\n")).toHaveLength(1);

    const parsed = JSON.parse(formatInventoryJson([]));
    expect(parsed.totalItems).toBe(0);
    expect(parsed.totalUnits).toBe(0);
    expect(parsed.totalCostValue).toBe(0);
    expect(parsed.totalRetailValue).toBe(0);
    expect(parsed.products).toEqual([]);
  });
});
