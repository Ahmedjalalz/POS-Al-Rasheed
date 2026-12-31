import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Search, Plus, MoreVertical, Package2, Lock, Eye, EyeOff, Pencil, Star, Trash2, Download, FileSpreadsheet, FileJson } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { CategoryPill } from "@/components/CategoryPill";
import { formatPkr, type Category, type DeletionReason, type Product } from "@/data/mock";
import { exportInventoryFile, type InventoryExportFormat } from "@/lib/exportInventory";
import { useInventoryStore } from "@/stores/inventoryStore";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

type Filter = "All" | Category;
type Mode = "create" | "edit";

const ADD_NEW = "__add_new__";

const Inventory = () => {
  const products = useInventoryStore((s) => s.products);
  const categories = useInventoryStore((s) => s.categories);
  const authed = useInventoryStore((s) => s.authed);
  const setAuthed = useInventoryStore((s) => s.setAuthed);
  const addProduct = useInventoryStore((s) => s.addProduct);
  const updateProduct = useInventoryStore((s) => s.updateProduct);
  const deleteProduct = useInventoryStore((s) => s.deleteProduct);
  const role = useInventoryStore((s) => s.role);
  const addCategory = useInventoryStore((s) => s.addCategory);

  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("create");
  const [editingId, setEditingId] = useState<string | null>(null);

  const [loginOpen, setLoginOpen] = useState(false);
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [pendingProduct, setPendingProduct] = useState<Product | null>(null);

  const [newCatOpen, setNewCatOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");

  const [form, setForm] = useState<{
    brand: string;
    variant: string;
    category: Category;
    costPrice: string;
    sellingPrice: string;
    stock: string;
  }>({
    brand: "",
    variant: "",
    category: categories[0] ?? "Other",
    costPrice: "",
    sellingPrice: "",
    stock: "",
  });

  // Refs for keyboard-only Add Product flow
  const nameRef = useRef<HTMLInputElement>(null);
  const variantRef = useRef<HTMLInputElement>(null);
  const categoryTriggerRef = useRef<HTMLButtonElement>(null);
  const costRef = useRef<HTMLInputElement>(null);
  const sellingRef = useRef<HTMLInputElement>(null);
  const stockRef = useRef<HTMLInputElement>(null);

  const rows = useMemo(
    () =>
      products
        .filter((p) => (filter === "All" ? true : p.category === filter))
        .filter((p) => p.name.toLowerCase().includes(query.toLowerCase())),
    [filter, query, products],
  );

  const openCreateForm = () => {
    setMode("create");
    setEditingId(null);
    setForm({
      brand: "",
      variant: "",
      category: categories[0] ?? "Other",
      costPrice: "",
      sellingPrice: "",
      stock: "",
    });
    setOpen(true);
  };

  const openEditForm = (p: Product) => {
    setMode("edit");
    setEditingId(p.id);
    setForm({
      brand: p.brand,
      variant: p.variant,
      category: p.category,
      costPrice: String(p.costPrice),
      sellingPrice: p.sellingPrice > 0 ? String(p.sellingPrice) : "",
      stock: String(p.stock),
    });
    setOpen(true);
  };

  const requireAuth = (next: () => void, product?: Product) => {
    if (authed) return next();
    setPendingProduct(product ?? null);
    setLoginForm({ username: "", password: "" });
    setLoginOpen(true);
  };

  const handleAddProductClick = () => requireAuth(openCreateForm);

  const handleEditClick = (p: Product) => requireAuth(() => openEditForm(p), p);

  // ---- Delete flow ----
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleteAuthOpen, setDeleteAuthOpen] = useState(false);
  const [deleteFormOpen, setDeleteFormOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteShowPassword, setDeleteShowPassword] = useState(false);
  const [deleteReason, setDeleteReason] = useState<DeletionReason>("Returning to Company");
  const [deleteComment, setDeleteComment] = useState("");

  const handleDeleteClick = (p: Product) => {
    setDeleteTarget(p);
    if (role === "owner" || authed) {
      setDeleteFormOpen(true);
      return;
    }
    setDeletePassword("");
    setDeleteAuthOpen(true);
  };

  const verifyDeletePassword = () => {
    if (deletePassword === "batainkrwalo") {
      setAuthed(true);
      setDeleteAuthOpen(false);
      setDeleteFormOpen(true);
    } else {
      toast.error("Incorrect Owner password");
    }
  };

  const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const wc = wordCount(deleteComment);
    if (wc < 20 || wc > 150) {
      toast.error(`Comment must be 20–150 words (currently ${wc}).`);
      return;
    }
    deleteProduct(deleteTarget.id, {
      reason: deleteReason,
      comment: deleteComment.trim(),
      deletedBy: role === "owner" ? "Owner" : "Employee",
    });
    toast.success(`${deleteTarget.name} deleted and archived.`);
    setDeleteFormOpen(false);
    setDeleteTarget(null);
    setDeleteComment("");
    setDeleteReason("Returning to Company");
  };

  const handleLogin = () => {
    if (loginForm.username === "dpwbilal" && loginForm.password === "batainkrwalo") {
      setAuthed(true);
      setLoginOpen(false);
      toast.success("Access granted");
      if (pendingProduct) openEditForm(pendingProduct);
      else openCreateForm();
      setPendingProduct(null);
    } else {
      toast.error("Invalid username or password");
    }
  };

  const handleSave = () => {
    const brand = form.brand.trim();
    const variant = form.variant.trim();
    if (!brand) {
      toast.error("Brand / product name is required");
      return;
    }
    if (!variant) {
      toast.error("Variant (e.g. 1kg, 250ml) is required");
      return;
    }
    const cost = parseFloat(form.costPrice);
    const sellTrimmed = form.sellingPrice.trim();
    const sell = sellTrimmed === "" ? 0 : parseFloat(sellTrimmed);
    const stock = parseInt(form.stock, 10);
    if (Number.isNaN(cost) || Number.isNaN(sell) || Number.isNaN(stock)) {
      toast.error("Please enter valid numbers for price and stock");
      return;
    }
    if (sell > 0 && sell < cost) {
      toast.error("Selling price must be higher than cost.");
      return;
    }
    const fullName = `${brand} (${variant})`;
    const duplicate = products.some(
      (p) =>
        p.name.toLowerCase() === fullName.toLowerCase() &&
        (mode === "create" || p.id !== editingId),
    );
    if (duplicate) {
      toast.error("Product already exists.");
      return;
    }
    const payload = {
      name: fullName,
      brand,
      variant,
      category: form.category,
      costPrice: cost,
      sellingPrice: sell,
      stock,
    };
    if (mode === "edit" && editingId) {
      updateProduct(editingId, payload);
      toast.success(`${payload.name} updated`);
    } else {
      addProduct(payload);
      toast.success(`${payload.name} added to inventory`);
    }
    setOpen(false);
  };

  const handleCategoryChange = (v: string) => {
    if (v === ADD_NEW) {
      setNewCatName("");
      setNewCatOpen(true);
      return;
    }
    setForm((f) => ({ ...f, category: v }));
    // After picking a category, jump to Cost price for fast keyboard entry
    requestAnimationFrame(() => costRef.current?.focus());
  };

  const handleCreateCategory = () => {
    const name = newCatName.trim();
    if (!name) {
      toast.error("Category name is required");
      return;
    }
    if (categories.includes(name)) {
      toast.error("Category already exists");
      return;
    }
    addCategory(name);
    setForm((f) => ({ ...f, category: name }));
    setNewCatOpen(false);
    toast.success(`Category "${name}" created`);
  };

  const stockPill = (n: number) => {
    if (n <= 10) return "bg-warning/15 text-warning ring-warning/30";
    if (n <= 20) return "bg-yellow-500/15 text-yellow-300 ring-yellow-500/30";
    return "bg-success/15 text-success ring-success/30";
  };

  const isLowMargin = (p: Product) => p.sellingPrice > 0 && p.sellingPrice - p.costPrice < 50;

  // Enter-key handlers for the Add/Edit Product flow
  const handleNameKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      variantRef.current?.focus();
    }
  };

  const handleVariantKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      categoryTriggerRef.current?.focus();
      categoryTriggerRef.current?.click();
    }
  };

  const handlePriceKeyDown = (
    e: KeyboardEvent<HTMLInputElement>,
    next: "selling" | "stock",
  ) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (next === "selling") sellingRef.current?.focus();
      else stockRef.current?.focus();
    }
  };

  const handleStockKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSave();
    }
  };

  const isFiltered = filter !== "All" || query.trim() !== "";

  const handleExport = async (items: Product[], format: InventoryExportFormat) => {
    if (items.length === 0) {
      toast.error("No products to export.");
      return;
    }
    try {
      const res = await exportInventoryFile(items, format);
      if (res.ok) {
        toast.success(
          res.path
            ? `Exported ${items.length} products to ${res.path}`
            : `Exported ${items.length} products as ${format.toUpperCase()}`,
        );
      } else if (!res.canceled) {
        toast.error(res.error || "Failed to export inventory");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to export inventory");
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto">
      <PageHeader title="Inventory" subtitle="Manage your products and stock levels.">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground hover:bg-surface transition-colors"
            >
              <Download className="h-4 w-4" /> Export
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {isFiltered ? (
              <>
                <DropdownMenuItem
                  onClick={() => handleExport(rows, "csv")}
                  className="cursor-pointer"
                >
                  <FileSpreadsheet className="h-4 w-4 mr-2" /> Export Filtered CSV ({rows.length})
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => handleExport(products, "csv")}
                  className="cursor-pointer"
                >
                  <FileSpreadsheet className="h-4 w-4 mr-2" /> Export All CSV ({products.length})
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => handleExport(rows, "json")}
                  className="cursor-pointer"
                >
                  <FileJson className="h-4 w-4 mr-2" /> Export Filtered JSON ({rows.length})
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => handleExport(products, "json")}
                  className="cursor-pointer"
                >
                  <FileJson className="h-4 w-4 mr-2" /> Export All JSON ({products.length})
                </DropdownMenuItem>
              </>
            ) : (
              <>
                <DropdownMenuItem
                  onClick={() => handleExport(products, "csv")}
                  className="cursor-pointer"
                >
                  <FileSpreadsheet className="h-4 w-4 mr-2" /> Export as CSV ({products.length})
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => handleExport(products, "json")}
                  className="cursor-pointer"
                >
                  <FileJson className="h-4 w-4 mr-2" /> Export as JSON ({products.length})
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        <button
          onClick={handleAddProductClick}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-glow transition-colors shadow-[0_0_0_1px_hsl(var(--primary)/0.4)]"
        >
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </PageHeader>

      {/* Search + Filters */}
      <div className="space-y-4 mb-6">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products..."
            className="w-full rounded-lg bg-input border border-border pl-10 pr-3 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 sm:flex-wrap sm:overflow-visible">
          {(["All", ...categories] as Filter[]).map((c) => (
            <button
              key={c}
              onClick={() => setFilter(c)}
              className={cn("chip whitespace-nowrap shrink-0", filter === c && "chip-active")}
            >
              {c === "All" ? "All Products" : c}
            </button>
          ))}
        </div>
      </div>

      {/* Table — desktop / tablet */}
      <div className="hidden md:block rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead className="bg-background/40 border-b border-border">
            <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
              <th className="px-5 py-3 font-medium">Product</th>
              <th className="px-5 py-3 font-medium">Category</th>
              <th className="px-5 py-3 font-medium">Cost Price</th>
              <th className="px-5 py-3 font-medium">Selling Price</th>
              <th className="px-5 py-3 font-medium">Stock</th>
              <th className="px-5 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-b border-border/60 last:border-0 hover:bg-surface/40 transition-colors">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-md bg-primary/10 text-primary grid place-items-center ring-1 ring-primary/20">
                      <Package2 className="h-4 w-4" />
                    </div>
                    <span className="font-medium">{p.name}</span>
                    {isLowMargin(p) && (
                      <Star
                        aria-hidden
                        className="h-3 w-3 text-red-500/80 fill-red-500/80 shrink-0"
                      />
                    )}
                  </div>
                </td>
                <td className="px-5 py-4">
                  <CategoryPill category={p.category} />
                </td>
                <td className="px-5 py-4 text-muted-foreground">{formatPkr(p.costPrice)}</td>
                <td className="px-5 py-4 font-medium">
                  {p.sellingPrice > 0 ? (
                    formatPkr(p.sellingPrice)
                  ) : (
                    <span className="text-muted-foreground italic font-normal">Not set</span>
                  )}
                </td>
                <td className="px-5 py-4">
                  <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset", stockPill(p.stock))}>
                    {p.stock} units
                  </span>
                </td>
                <td className="px-5 py-4 text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="h-8 w-8 inline-grid place-items-center rounded-md text-muted-foreground hover:bg-surface hover:text-foreground transition-colors">
                        <MoreVertical className="h-4 w-4" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem onClick={() => handleEditClick(p)} className="cursor-pointer">
                        <Pencil className="h-4 w-4 mr-2" /> Edit product
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => handleDeleteClick(p)}
                        className="cursor-pointer text-destructive focus:text-destructive"
                      >
                        <Trash2 className="h-4 w-4 mr-2" /> Delete product
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-muted-foreground">
                  No products match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      </div>

      {/* Card list — mobile */}
      <div className="md:hidden space-y-3">
        {rows.map((p) => (
          <div key={p.id} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-md bg-primary/10 text-primary grid place-items-center ring-1 ring-primary/20 shrink-0">
                <Package2 className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div className="font-semibold truncate">{p.name}</div>
                    {isLowMargin(p) && (
                      <Star
                        aria-hidden
                        className="h-3 w-3 text-red-500/80 fill-red-500/80 shrink-0"
                      />
                    )}
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="h-8 w-8 -mr-2 -mt-1 shrink-0 inline-grid place-items-center rounded-md text-muted-foreground hover:bg-surface hover:text-foreground transition-colors">
                        <MoreVertical className="h-4 w-4" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem onClick={() => handleEditClick(p)} className="cursor-pointer">
                        <Pencil className="h-4 w-4 mr-2" /> Edit product
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => handleDeleteClick(p)}
                        className="cursor-pointer text-destructive focus:text-destructive"
                      >
                        <Trash2 className="h-4 w-4 mr-2" /> Delete product
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <div className="mt-1.5">
                  <CategoryPill category={p.category} />
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <div className="text-muted-foreground">Cost</div>
                    <div className="font-medium text-sm">{formatPkr(p.costPrice)}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Selling</div>
                    <div className="font-medium text-sm">
                      {p.sellingPrice > 0 ? (
                        formatPkr(p.sellingPrice)
                      ) : (
                        <span className="text-muted-foreground italic font-normal">Not set</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Stock</div>
                    <span className={cn("inline-flex mt-0.5 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset", stockPill(p.stock))}>
                      {p.stock} units
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
        {rows.length === 0 && (
          <div className="rounded-xl border border-border bg-card px-5 py-12 text-center text-muted-foreground">
            No products match your filters.
          </div>
        )}
      </div>

      {/* Product form modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{mode === "edit" ? "Edit Product" : "Add Product"}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSave();
            }}
            className="space-y-4 py-2"
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Brand / Name</label>
                <input
                  ref={nameRef}
                  autoFocus
                  value={form.brand}
                  onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
                  onKeyDown={handleNameKeyDown}
                  placeholder="e.g. Sufi"
                  className="w-full rounded-lg bg-input border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Variant</label>
                <input
                  ref={variantRef}
                  value={form.variant}
                  onChange={(e) => setForm((f) => ({ ...f, variant: e.target.value }))}
                  onKeyDown={handleVariantKeyDown}
                  placeholder="e.g. 1kg"
                  className="w-full rounded-lg bg-input border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Category</label>
              <Select value={form.category} onValueChange={handleCategoryChange}>
                <SelectTrigger ref={categoryTriggerRef}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                  <SelectItem value={ADD_NEW} className="text-primary font-medium">
                    + Add new category
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Cost price</label>
                <input
                  ref={costRef}
                  type="number"
                  step="0.01"
                  value={form.costPrice}
                  onChange={(e) => setForm((f) => ({ ...f, costPrice: e.target.value }))}
                  onKeyDown={(e) => handlePriceKeyDown(e, "selling")}
                  placeholder="0.00"
                  className="w-full rounded-lg bg-input border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Selling price</label>
                <input
                  ref={sellingRef}
                  type="number"
                  step="0.01"
                  value={form.sellingPrice}
                  onChange={(e) => setForm((f) => ({ ...f, sellingPrice: e.target.value }))}
                  onKeyDown={(e) => handlePriceKeyDown(e, "stock")}
                  placeholder="0.00"
                  className="w-full rounded-lg bg-input border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Stock (units)</label>
              <input
                ref={stockRef}
                type="number"
                value={form.stock}
                onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                onKeyDown={handleStockKeyDown}
                placeholder="0"
                className="w-full rounded-lg bg-input border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition"
              />
            </div>
            <DialogFooter className="gap-2 sm:gap-2 pt-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex items-center justify-center rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-surface hover:text-foreground transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-glow transition-colors"
              >
                {mode === "edit" ? <><Pencil className="h-4 w-4" /> Save changes</> : <><Plus className="h-4 w-4" /> Add Product</>}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add-new-category modal */}
      <Dialog open={newCatOpen} onOpenChange={setNewCatOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>New Category</DialogTitle>
            <p className="text-sm text-muted-foreground">
              Create a new product category. It will appear as a filter chip across the app.
            </p>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleCreateCategory();
            }}
            className="space-y-4 py-2"
          >
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Category name</label>
              <input
                autoFocus
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="e.g. Medical"
                className="w-full rounded-lg bg-input border border-primary/40 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition"
              />
            </div>
            <DialogFooter className="gap-2 sm:gap-2">
              <button
                type="button"
                onClick={() => setNewCatOpen(false)}
                className="inline-flex items-center justify-center rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-surface hover:text-foreground transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-glow transition-colors"
              >
                <Plus className="h-4 w-4" /> Create
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Login modal */}
      <Dialog open={loginOpen} onOpenChange={setLoginOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <div className="mx-auto h-12 w-12 rounded-full bg-primary/15 text-primary grid place-items-center ring-1 ring-primary/30 mb-2">
              <Lock className="h-5 w-5" />
            </div>
            <DialogTitle className="text-center">Authentication Required</DialogTitle>
            <p className="text-center text-sm text-muted-foreground">
              Sign in to manage products
            </p>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleLogin();
            }}
            className="space-y-4 py-2"
          >
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Username</label>
              <input
                autoFocus
                value={loginForm.username}
                onChange={(e) => setLoginForm((f) => ({ ...f, username: e.target.value }))}
                placeholder="Enter username"
                className="w-full rounded-lg bg-input border border-primary/40 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={loginForm.password}
                  onChange={(e) => setLoginForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="Enter password"
                  className="w-full rounded-lg bg-input border border-primary/40 px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 grid place-items-center rounded-md text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-glow transition-colors shadow-[0_0_0_1px_hsl(var(--primary)/0.4)]"
            >
              Login
            </button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete — Owner password gate (employees only) */}
      <Dialog open={deleteAuthOpen} onOpenChange={setDeleteAuthOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-destructive" /> Owner password required
            </DialogTitle>
            <p className="text-sm text-muted-foreground">
              Deleting a product is restricted. Please enter the Owner password to continue.
            </p>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              verifyDeletePassword();
            }}
            className="space-y-3 py-2"
          >
            <div className="relative">
              <input
                autoFocus
                type={deleteShowPassword ? "text" : "password"}
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Owner password"
                className="w-full rounded-lg bg-input border border-border px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-destructive/40 focus:border-destructive/40 transition"
              />
              <button
                type="button"
                onClick={() => setDeleteShowPassword((s) => !s)}
                className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 grid place-items-center rounded-md text-muted-foreground hover:text-foreground transition-colors"
                aria-label={deleteShowPassword ? "Hide password" : "Show password"}
              >
                {deleteShowPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <DialogFooter className="gap-2 sm:gap-2">
              <button
                type="button"
                onClick={() => setDeleteAuthOpen(false)}
                className="inline-flex items-center justify-center rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-surface hover:text-foreground transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground hover:bg-destructive/90 transition-colors"
              >
                Continue
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete — reason + audit comment */}
      <Dialog open={deleteFormOpen} onOpenChange={setDeleteFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="h-4 w-4" /> Delete product
            </DialogTitle>
            <p className="text-sm text-muted-foreground">
              This will be archived to <span className="font-medium text-foreground">Returns &amp; Waste Logs</span>.
            </p>
          </DialogHeader>

          {deleteTarget && (
            <div className="rounded-lg border border-border bg-background/40 p-3 text-sm">
              <div className="font-medium">{deleteTarget.name}</div>
              <div className="mt-1.5 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <div className="text-muted-foreground">Cost</div>
                  <div className="font-medium">{formatPkr(deleteTarget.costPrice)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Sell</div>
                  <div className="font-medium">{formatPkr(deleteTarget.sellingPrice)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Stock</div>
                  <div className="font-medium">{deleteTarget.stock} units</div>
                </div>
              </div>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              confirmDelete();
            }}
            className="space-y-4 py-2"
          >
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Reason</label>
              <Select
                value={deleteReason}
                onValueChange={(v) => setDeleteReason(v as DeletionReason)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Returning to Company">Returning to Company</SelectItem>
                  <SelectItem value="No longer selling">No longer selling</SelectItem>
                  <SelectItem value="Expired">Expired</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-muted-foreground">Comment (20–150 words)</label>
                <span className={cn(
                  "text-[11px]",
                  wordCount(deleteComment) < 20 || wordCount(deleteComment) > 150
                    ? "text-destructive"
                    : "text-muted-foreground",
                )}>
                  {wordCount(deleteComment)} words
                </span>
              </div>
              <textarea
                value={deleteComment}
                onChange={(e) => setDeleteComment(e.target.value)}
                rows={5}
                placeholder="Describe what happened, batch / supplier info, expiry date, decision context…"
                className="w-full rounded-lg bg-input border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-destructive/40 focus:border-destructive/40 transition resize-none"
              />
            </div>
            <DialogFooter className="gap-2 sm:gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteFormOpen(false)}
                className="inline-flex items-center justify-center rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-surface hover:text-foreground transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground hover:bg-destructive/90 transition-colors"
              >
                <Trash2 className="h-4 w-4" /> Delete &amp; Archive
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Inventory;
