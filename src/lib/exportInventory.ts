import type { Product } from "@/data/mock";

export type InventoryExportFormat = "csv" | "json";

export interface ExportResult {
  ok: boolean;
  path?: string;
  canceled?: boolean;
  error?: string;
}

const escapeCsvField = (value: string | number): string => {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

/**
 * Formats an inventory product list as a UTF-8 BOM-prefixed RFC 4180 CSV string
 * suitable for Excel and Google Sheets.
 */
export const formatInventoryCsv = (products: Product[]): string => {
  const headers = [
    "ID",
    "Product Name",
    "Brand",
    "Variant",
    "Category",
    "Cost Price (PKR)",
    "Selling Price (PKR)",
    "Stock",
    "Stock Value (Cost)",
    "Stock Value (Retail)",
  ];

  const lines = [headers.map(escapeCsvField).join(",")];

  for (const p of products) {
    lines.push(
      [
        p.id,
        p.name,
        p.brand,
        p.variant,
        p.category,
        p.costPrice,
        p.sellingPrice,
        p.stock,
        p.costPrice * p.stock,
        p.sellingPrice * p.stock,
      ]
        .map(escapeCsvField)
        .join(","),
    );
  }

  return `\uFEFF${lines.join("\r\n")}`;
};

/**
 * Formats an inventory product list as a structured JSON report with summary totals.
 */
export const formatInventoryJson = (products: Product[]): string => {
  const totalUnits = products.reduce((sum, p) => sum + p.stock, 0);
  const totalCostValue = products.reduce((sum, p) => sum + p.costPrice * p.stock, 0);
  const totalRetailValue = products.reduce((sum, p) => sum + p.sellingPrice * p.stock, 0);

  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      totalItems: products.length,
      totalUnits,
      totalCostValue,
      totalRetailValue,
      products,
    },
    null,
    2,
  );
};

/**
 * Exports the given inventory products as CSV or JSON via Electron's native Save dialog
 * when running on desktop, or via a browser download otherwise.
 */
export const exportInventoryFile = async (
  products: Product[],
  format: InventoryExportFormat,
): Promise<ExportResult> => {
  const stamp = new Date().toISOString().slice(0, 10);
  const defaultFilename = `al-rashid-inventory-${stamp}.${format}`;
  const content =
    format === "csv" ? formatInventoryCsv(products) : formatInventoryJson(products);

  if (window.desktopAPI?.saveFile) {
    const filters =
      format === "csv"
        ? [{ name: "CSV Spreadsheet", extensions: ["csv"] }]
        : [{ name: "JSON Data", extensions: ["json"] }];
    return window.desktopAPI.saveFile({ defaultFilename, content, filters });
  }

  const mimeType =
    format === "csv" ? "text/csv;charset=utf-8;" : "application/json;charset=utf-8;";
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = defaultFilename;
  a.click();
  URL.revokeObjectURL(url);
  return { ok: true };
};
