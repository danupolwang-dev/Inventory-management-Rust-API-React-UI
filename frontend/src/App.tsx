import { useEffect, useRef, useState, type FormEvent } from "react";

import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "./services/productService";

import { getToken, logout } from "./services/authService";
import { reconcileInventory } from "./services/inventoryService";
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "./services/categoryService";
import {
  getSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  getSupplierPerformance,
} from "./services/supplierService";
import {
  getPurchaseOrders,
  getPurchaseOrderById,
  createPurchaseOrder,
  receivePurchaseOrder,
  getPurchaseOrderSummary,
  getPurchaseOrderReceipts,
  cancelPurchaseOrder,
} from "./services/purchaseOrderService";
import {
  getStockMovements,
  createStockMovement,
  adjustStock,
} from "./services/stockMovementService";
import { getSalesReport } from "./services/salesService";
import { getAuditLogs } from "./services/auditLogService";

import type {
  Product,
  ProductListResponse,
  CreateProductRequest,
  UpdateProductRequest,
} from "./types/product";
import type { Category } from "./types/category";
import type {
  Supplier,
  CreateSupplierRequest,
  SupplierPerformance,
} from "./types/supplier";
import type {
  PurchaseOrderListItem,
  PurchaseOrderPagination,
  PurchaseOrderFullDetail,
  PurchaseOrderSummary,
  PurchaseOrderReceiptHistory,
  CreatePurchaseOrderRequest,
} from "./types/purchaseOrder";
import type {
  StockMovementHistory,
  StockMovementPagination,
} from "./types/stockMovement";
import type { SalesReportResponse } from "./types/salesReport";
import type { AuditLogResponse } from "./types/auditLog";

import { getErrorMessage } from "./utils/error";
import { getRoleFromToken } from "./utils/jwt";

import Dashboard from "./components/Dashboard";
import Login from "./components/Login";
import Sidebar, { type ViewKey } from "./components/Sidebar";
import ProductModal, { type ProductForm } from "./components/ProductModal";
import ProductTable from "./components/ProductTable";
import SupplierModal, { type SupplierForm } from "./components/SupplierModal";
import SupplierTable from "./components/SupplierTable";
import SupplierPerformancePanel from "./components/SupplierPerformancePanel";
import ConfirmDialog from "./components/ConfirmDialog";
import CategoryModal from "./components/CategoryModal";
import CategoryTable from "./components/CategoryTable";
import PurchaseOrderTable from "./components/PurchaseOrderTable";
import PurchaseOrderCreateModal, {
  type PurchaseOrderForm,
} from "./components/PurchaseOrderCreateModal";
import PurchaseOrderDetailPanel from "./components/PurchaseOrderDetailPanel";
import StockMovementTable from "./components/StockMovementTable";
import StockActionModal, {
  type StockActionForm,
  type StockActionMode,
} from "./components/StockActionModal";
import ReconcileModal from "./components/ReconcileModal";
import SalesReportView from "./components/SalesReportView";
import AuditLogTable from "./components/AuditLogTable";
import ToastStack from "./components/ToastStack";
import type { ToastMessage, ToastKind } from "./components/Toast";
import ThemeToggle from "./components/ThemeToggle";
import LanguageToggle from "./components/LanguageToggle";
import MobileDrawer from "./components/MobileDrawer";
import { useI18n } from "./i18n/useI18n";

import "./App.css";

const emptyForm: ProductForm = {
  name: "",
  description: "",
  price: "",
  stock: "0",
  category_id: "",
};

const emptySupplierForm: SupplierForm = {
  name: "",
  phone: "",
  email: "",
  address: "",
};

const emptyPurchaseOrderForm: PurchaseOrderForm = {
  supplier_id: "",
  items: [],
};

const emptyStockActionForm: StockActionForm = {
  product_id: "",
  movement_type: "IN",
  quantity: "1",
  actual_stock: "0",
  note: "",
};

const emptyReconcileForm = {
  actual_stock: "0",
  note: "",
};

// What the confirmation popup is currently asking about, if anything.
type PendingDelete =
  | { kind: "product"; item: Product }
  | { kind: "supplier"; item: Supplier }
  | { kind: "category"; item: Category };

function App() {
  const { t } = useI18n();
  const [token, setToken] = useState<string | null>(getToken());
  const role = getRoleFromToken(token);
  const [activeView, setActiveView] = useState<ViewKey>("overview");

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");

  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [supplierForm, setSupplierForm] =
    useState<SupplierForm>(emptySupplierForm);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [supplierPerformance, setSupplierPerformance] =
    useState<SupplierPerformance | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(
    null
  );
  const [categoryName, setCategoryName] = useState("");
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [purchaseOrders, setPurchaseOrders] = useState<
    PurchaseOrderListItem[]
  >([]);
  const [purchaseOrdersPagination, setPurchaseOrdersPagination] =
    useState<PurchaseOrderPagination>({
      page: 1,
      limit: 10,
      total: 0,
      total_pages: 1,
    });
  const [purchaseOrderStatus, setPurchaseOrderStatus] = useState("");
  const [purchaseOrdersLoading, setPurchaseOrdersLoading] = useState(false);
  const [showPurchaseOrderForm, setShowPurchaseOrderForm] = useState(false);
  const [purchaseOrderForm, setPurchaseOrderForm] =
    useState<PurchaseOrderForm>(emptyPurchaseOrderForm);
  const [selectedPurchaseOrder, setSelectedPurchaseOrder] =
    useState<PurchaseOrderFullDetail | null>(null);
  const [purchaseOrderSummary, setPurchaseOrderSummary] =
    useState<PurchaseOrderSummary | null>(null);
  const [purchaseOrderReceipts, setPurchaseOrderReceipts] = useState<
    PurchaseOrderReceiptHistory[]
  >([]);
  const [purchaseOrderActionLoading, setPurchaseOrderActionLoading] =
    useState(false);
  const [stockMovements, setStockMovements] = useState<
    StockMovementHistory[]
  >([]);
  const [stockMovementsPagination, setStockMovementsPagination] =
    useState<StockMovementPagination>({
      page: 1,
      limit: 10,
      total: 0,
      total_pages: 1,
    });
  const [stockMovementType, setStockMovementType] = useState("");
  const [stockMovementsLoading, setStockMovementsLoading] = useState(false);
  const [stockActionMode, setStockActionMode] =
    useState<StockActionMode | null>(null);
  const [stockActionForm, setStockActionForm] =
    useState<StockActionForm>(emptyStockActionForm);
  const [reconcileProduct, setReconcileProduct] = useState<Product | null>(
    null
  );
  const [reconcileForm, setReconcileForm] = useState(emptyReconcileForm);
  const [salesReport, setSalesReport] = useState<SalesReportResponse | null>(
    null
  );
  const [salesFromDate, setSalesFromDate] = useState("");
  const [salesToDate, setSalesToDate] = useState("");
  const [salesLoading, setSalesLoading] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLogResponse | null>(null);
  const [auditAction, setAuditAction] = useState("");
  const [auditLoading, setAuditLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastId = useRef(0);
  const [drawerOpen, setDrawerOpen] = useState(false);

  function pushToast(kind: ToastKind, text: string) {
    toastId.current += 1;

    setToasts((items) => [
      ...items,
      { id: toastId.current, kind, text },
    ]);
  }

  function dismissToast(id: number) {
    setToasts((items) => items.filter((toast) => toast.id !== id));
  }

  // Every status message becomes a toast (and disappears on its own).
  useEffect(() => {
    if (message) {
      pushToast("success", message);
      setMessage("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message]);

  // Every error is also surfaced as a toast.
  useEffect(() => {
    if (error) {
      pushToast("error", error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  async function loadProducts(
    currentPage = page,
    currentSearch = search
  ) {
    setLoading(true);
    setError("");

    try {
      const result: ProductListResponse = await getProducts(
        currentPage,
        10,
        currentSearch
      );

      setProducts(result.data);
      setPage(result.page);
      setTotalPages(result.total_pages);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) {
      void loadProducts(1, "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // The axios interceptor clears the token on 401 and fires this event,
  // so an expired session drops back to the login screen automatically.
  useEffect(() => {
    function handleUnauthorized() {
      setToken(null);
      setProducts([]);
      setShowForm(false);
    }

    window.addEventListener("auth:unauthorized", handleUnauthorized);

    return () =>
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
  }, []);

  // Load categories once a session exists (for the product form dropdown).
  useEffect(() => {
    if (!token) {
      setCategories([]);
      setSuppliers([]);
      return;
    }

    async function loadCategories() {
      try {
        setCategories(await getCategories());
      } catch (err: unknown) {
        setError(getErrorMessage(err));
      }
    }

    async function loadSuppliers() {
      try {
        setSuppliers(await getSuppliers());
      } catch (err: unknown) {
        setError(getErrorMessage(err));
      }
    }

    void loadCategories();
    void loadSuppliers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  function openCreateForm() {
    setEditingProduct(null);
    setForm(emptyForm);
    setShowForm(true);
    setError("");
    setMessage("");
  }

  function openEditForm(product: Product) {
    setEditingProduct(product);

    setForm({
      name: product.name,
      description: product.description || "",
      price: product.price,
      stock: String(product.stock),
      category_id: product.category_id
        ? String(product.category_id)
        : "",
    });

    setShowForm(true);
    setError("");
    setMessage("");
  }

  function closeForm() {
    setShowForm(false);
    setEditingProduct(null);
    setForm(emptyForm);
  }

  // Close the product modal with Escape
  useEffect(() => {
    if (!showForm) return;

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeForm();
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showForm]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setMessage("");

    const categoryId = form.category_id.trim()
      ? Number(form.category_id)
      : null;

    if (
      categoryId !== null &&
      (!Number.isSafeInteger(categoryId) || categoryId <= 0)
    ) {
                setError(t("errCategoryId"));
      return;
    }

    const commonData = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      price: form.price,
      category_id: categoryId,
    };

    if (!commonData.name) {
      setError(t("errProductName"));
      return;
    }

    if (
      !Number.isFinite(Number(commonData.price)) ||
      Number(commonData.price) < 0
    ) {
      setError(t("errPrice"));
      return;
    }

    setLoading(true);

    try {
      if (editingProduct) {
        const data: UpdateProductRequest = commonData;

        await updateProduct(editingProduct.id, data);

        setMessage(t("productSaved"));
      } else {
        const stock = Number(form.stock);

        if (!Number.isSafeInteger(stock) || stock < 0) {
          setError(t("errStock"));
          return;
        }

        const data: CreateProductRequest = {
          ...commonData,
          stock,
        };

        await createProduct(data);

        setMessage(t("productCreated"));
      }

      closeForm();
      await loadProducts(page, search);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;

    setDeleting(true);
    setError("");
    setMessage("");

    try {
      if (pendingDelete.kind === "product") {
        await deleteProduct(pendingDelete.item.id);

        setMessage(t("productDeleted"));

        const nextPage =
          products.length === 1 && page > 1
            ? page - 1
            : page;

        await loadProducts(nextPage, search);
      } else {
        if (pendingDelete.kind === "supplier") {
          await deleteSupplier(pendingDelete.item.id);

          setMessage(t("supplierDeleted"));
          setSuppliers(await getSuppliers());
        } else {
          await deleteCategory(pendingDelete.item.id);

          setMessage(t("categoryDeleted"));
          setCategories(await getCategories());
        }
      }

      setPendingDelete(null);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  function handleLogout() {
    logout();
    setToken(null);
    setProducts([]);
  }

  function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void loadProducts(1, search);
  }

  function openCreateSupplier() {
    setEditingSupplier(null);
    setSupplierForm(emptySupplierForm);
    setShowSupplierForm(true);
    setError("");
    setMessage("");
  }

  function openEditSupplier(supplier: Supplier) {
    setEditingSupplier(supplier);
    setSupplierForm({
      name: supplier.name,
      phone: supplier.phone || "",
      email: supplier.email || "",
      address: supplier.address || "",
    });
    setShowSupplierForm(true);
    setError("");
    setMessage("");
  }

  function closeSupplierForm() {
    setShowSupplierForm(false);
    setEditingSupplier(null);
    setSupplierForm(emptySupplierForm);
  }

  async function handleSupplierSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setMessage("");

    const data: CreateSupplierRequest = {
      name: supplierForm.name.trim(),
      phone: supplierForm.phone.trim() || null,
      email: supplierForm.email.trim() || null,
      address: supplierForm.address.trim() || null,
    };

    if (!data.name) {
      setError(t("errSupplierName"));
      return;
    }

    setLoading(true);

    try {
      if (editingSupplier) {
        await updateSupplier(editingSupplier.id, data);
        setMessage(t("supplierSaved"));
      } else {
        await createSupplier(data);
        setMessage(t("supplierCreated"));
      }

      closeSupplierForm();
      setSuppliers(await getSuppliers());
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleViewSupplierPerformance(supplier: Supplier) {
    setError("");

    try {
      setSupplierPerformance(await getSupplierPerformance(supplier.id));
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    }
  }

  async function loadPurchaseOrders(
    page = purchaseOrdersPagination.page,
    status = purchaseOrderStatus
  ) {
    setPurchaseOrdersLoading(true);
    setError("");

    try {
      const result = await getPurchaseOrders({
        page,
        limit: 10,
        status: status || undefined,
      });

      setPurchaseOrders(result.data);
      setPurchaseOrdersPagination(result.pagination);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setPurchaseOrdersLoading(false);
    }
  }

  useEffect(() => {
    if (activeView === "purchase-orders") {
      void loadPurchaseOrders(1, purchaseOrderStatus);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeView]);

  function openCreatePurchaseOrder() {
    setPurchaseOrderForm(emptyPurchaseOrderForm);
    setShowPurchaseOrderForm(true);
    setError("");
    setMessage("");
  }

  async function handlePurchaseOrderSubmit(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setError("");
    setMessage("");

    const supplierId = Number(purchaseOrderForm.supplier_id);

    if (!Number.isSafeInteger(supplierId) || supplierId <= 0) {
      setError(t("errSupplierRequired"));
      return;
    }

    if (purchaseOrderForm.items.length === 0) {
      setError(t("addAtLeastOneItem"));
      return;
    }

    const invalidItem = purchaseOrderForm.items.some(
      (item) =>
        item.product_id <= 0 ||
        item.quantity < 1 ||
        !Number.isFinite(Number(item.unit_cost)) ||
        Number(item.unit_cost) < 0
    );

    if (invalidItem) {
      setError(t("errInvalidItems"));
      return;
    }

    const data: CreatePurchaseOrderRequest = {
      supplier_id: supplierId,
      items: purchaseOrderForm.items.map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
        unit_cost: String(item.unit_cost),
      })),
    };

    setLoading(true);

    try {
      await createPurchaseOrder(data);

      setMessage(t("orderCreated"));
      setShowPurchaseOrderForm(false);
      setPurchaseOrderForm(emptyPurchaseOrderForm);
      await loadPurchaseOrders(1, purchaseOrderStatus);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function openPurchaseOrder(order: PurchaseOrderListItem) {
    setError("");
    setPurchaseOrderActionLoading(true);

    try {
      const [detail, summary, receipts] = await Promise.all([
        getPurchaseOrderById(order.id),
        getPurchaseOrderSummary(order.id),
        getPurchaseOrderReceipts(order.id),
      ]);

      setSelectedPurchaseOrder(detail);
      setPurchaseOrderSummary(summary);
      setPurchaseOrderReceipts(receipts);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setPurchaseOrderActionLoading(false);
    }
  }

  async function handleReceivePurchaseOrder() {
    if (!selectedPurchaseOrder) return;

    const items = selectedPurchaseOrder.items.map((item) => ({
      product_id: item.product_id,
      quantity: item.quantity,
    }));

    setPurchaseOrderActionLoading(true);
    setError("");
    setMessage("");

    try {
      await receivePurchaseOrder(selectedPurchaseOrder.id, { items });

      setMessage(t("orderReceived"));
      await loadPurchaseOrders(purchaseOrdersPagination.page, purchaseOrderStatus);
      await refreshSelectedPurchaseOrder(selectedPurchaseOrder.id);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setPurchaseOrderActionLoading(false);
    }
  }

  async function handleCancelPurchaseOrder(reason: string) {
    if (!selectedPurchaseOrder) return;

    setPurchaseOrderActionLoading(true);
    setError("");
    setMessage("");

    try {
      await cancelPurchaseOrder(selectedPurchaseOrder.id, {
        reason: reason.trim() || null,
      });

      setMessage(t("orderCancelled"));
      await loadPurchaseOrders(purchaseOrdersPagination.page, purchaseOrderStatus);
      await refreshSelectedPurchaseOrder(selectedPurchaseOrder.id);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setPurchaseOrderActionLoading(false);
    }
  }

  async function refreshSelectedPurchaseOrder(id: number) {
    try {
      const [detail, summary, receipts] = await Promise.all([
        getPurchaseOrderById(id),
        getPurchaseOrderSummary(id),
        getPurchaseOrderReceipts(id),
      ]);

      setSelectedPurchaseOrder(detail);
      setPurchaseOrderSummary(summary);
      setPurchaseOrderReceipts(receipts);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    }
  }

  async function loadStockMovements(
    page = stockMovementsPagination.page,
    movementType = stockMovementType
  ) {
    setStockMovementsLoading(true);
    setError("");

    try {
      const result = await getStockMovements({
        page,
        limit: 10,
        movement_type: movementType || undefined,
      });

      setStockMovements(result.data);
      setStockMovementsPagination(result.pagination);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setStockMovementsLoading(false);
    }
  }

  useEffect(() => {
    if (activeView === "stock-movements") {
      void loadStockMovements(1, stockMovementType);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeView]);

  function openStockAction(mode: StockActionMode) {
    setStockActionMode(mode);
    setStockActionForm(emptyStockActionForm);
    setError("");
    setMessage("");
  }

  async function handleStockActionSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setMessage("");

    const productId = Number(stockActionForm.product_id);

    if (!Number.isSafeInteger(productId) || productId <= 0) {
      setError(t("errProductRequired"));
      return;
    }

    setLoading(true);

    try {
      if (stockActionMode === "adjustment") {
        const actualStock = Number(stockActionForm.actual_stock);

        if (!Number.isSafeInteger(actualStock) || actualStock < 0) {
          setError(t("errActualStock"));
          return;
        }

        await adjustStock({
          product_id: productId,
          actual_stock: actualStock,
          note: stockActionForm.note.trim() || null,
        });

        setMessage(t("stockAdjusted"));
      } else {
        const quantity = Number(stockActionForm.quantity);

        if (!Number.isSafeInteger(quantity) || quantity < 1) {
          setError(t("errQuantity"));
          return;
        }

        await createStockMovement({
          product_id: productId,
          movement_type: stockActionForm.movement_type,
          quantity,
          note: stockActionForm.note.trim() || null,
        });

        setMessage(t("stockRecorded"));
      }

      setStockActionMode(null);
      setStockActionForm(emptyStockActionForm);
      await loadStockMovements(stockMovementsPagination.page, stockMovementType);
      await loadProducts(page, search);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  function openReconcile(product: Product) {
    setReconcileProduct(product);
    setReconcileForm({ actual_stock: String(product.stock), note: "" });
    setError("");
    setMessage("");
  }

  async function handleReconcileSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!reconcileProduct) return;

    setError("");
    setMessage("");

    const actualStock = Number(reconcileForm.actual_stock);

    if (!Number.isSafeInteger(actualStock) || actualStock < 0) {
      setError(t("errActualStock"));
      return;
    }

    if (!reconcileForm.note.trim()) {
      setError(t("errNoteRequired"));
      return;
    }

    setLoading(true);

    try {
      const result = await reconcileInventory(reconcileProduct.id, {
        actual_stock: actualStock,
        note: reconcileForm.note.trim(),
      });

      setMessage(result.message);
      setReconcileProduct(null);
      setReconcileForm(emptyReconcileForm);
      await loadProducts(page, search);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function loadSalesReport(
    page = 1,
    fromDate = salesFromDate,
    toDate = salesToDate
  ) {
    setSalesLoading(true);
    setError("");

    try {
      setSalesReport(
        await getSalesReport({
          page,
          limit: 10,
          from_date: fromDate || undefined,
          to_date: toDate || undefined,
        })
      );
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setSalesLoading(false);
    }
  }

  useEffect(() => {
    if (activeView === "sales") {
      void loadSalesReport(1, "", "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeView]);

  async function loadAuditLogs(page = 1, action = auditAction) {
    setAuditLoading(true);
    setError("");

    try {
      setAuditLogs(
        await getAuditLogs({
          page,
          limit: 10,
          action: action || undefined,
        })
      );
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setAuditLoading(false);
    }
  }

  useEffect(() => {
    if (activeView === "audit-logs") {
      void loadAuditLogs(1, auditAction);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeView]);

  function openCreateCategory() {
    setEditingCategory(null);
    setCategoryName("");
    setShowCategoryForm(true);
    setError("");
    setMessage("");
  }

  function openEditCategory(category: Category) {
    setEditingCategory(category);
    setCategoryName(category.name);
    setShowCategoryForm(true);
    setError("");
    setMessage("");
  }

  function closeCategoryForm() {
    setShowCategoryForm(false);
    setEditingCategory(null);
    setCategoryName("");
  }

  async function handleCategorySubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setMessage("");

    const name = categoryName.trim();

    if (!name) {
      setError(t("errCategoryName"));
      return;
    }

    setLoading(true);

    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, { name });
        setMessage(t("categorySaved"));
      } else {
        await createCategory({ name });
        setMessage(t("categoryCreated"));
      }

      closeCategoryForm();
      setCategories(await getCategories());
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return <Login onLogin={setToken} />;
  }

  return (
    <div className="dashboard">
      <header className="topbar">
        <button
          type="button"
          className="menu-toggle"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open menu"
          aria-expanded={drawerOpen}
        >
          <span className="menu-bar" />
          <span className="menu-bar" />
          <span className="menu-bar" />
        </button>

        <h1>{t("appName")}</h1>
        {role && <span className="role-badge">{role}</span>}
        <LanguageToggle />
        <ThemeToggle />
        <button className="logout-button" onClick={handleLogout}>
          {t("logout")}
        </button>
      </header>

      <div className="dashboard-layout">
        <Sidebar
          activeView={activeView}
          role={role}
          onChange={setActiveView}
        />

        <MobileDrawer
          open={drawerOpen}
          activeView={activeView}
          role={role}
          onChange={setActiveView}
          onClose={() => setDrawerOpen(false)}
        />

        <main className="main-content">
          {activeView === "overview" && <Dashboard view="overview" />}

          {activeView === "inventory" && <Dashboard view="inventory" />}

          {activeView === "catalogue" && (
            <>
              <div className="page-heading">
                <div>
                  <h2>{t("productManagement")}</h2>
                  <p>{t("productManagementSubtitle")}</p>
                </div>

                <button onClick={openCreateForm}>{t("addProduct")}</button>
              </div>

              {message && <p className="success">{message}</p>}
              {error && <p className="error">{error}</p>}

              <form className="search-form" onSubmit={handleSearch}>
                <input
                  type="text"
                  placeholder={t("searchProductPlaceholder")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                <button type="submit">{t("search")}</button>
              </form>
            </>
          )}

          {activeView === "suppliers" && (
            <>
              <div className="page-heading">
                <div>
                  <h2>{t("supplierManagement")}</h2>
                  <p>{t("supplierManagementSubtitle")}</p>
                </div>

                <button onClick={openCreateSupplier}>
                  {t("addSupplier")}
                </button>
              </div>

              {message && <p className="success">{message}</p>}
              {error && <p className="error">{error}</p>}
            </>
          )}

          {activeView === "categories" && (
            <>
              <div className="page-heading">
                <div>
                  <h2>{t("categoryManagement")}</h2>
                  <p>{t("categoryManagementSubtitle")}</p>
                </div>

                <button onClick={openCreateCategory}>
                  {t("addCategory")}
                </button>
              </div>

              {message && <p className="success">{message}</p>}
              {error && <p className="error">{error}</p>}
            </>
          )}

          {activeView === "purchase-orders" && (
            <>
              <div className="page-heading">
                <div>
                  <h2>{t("purchaseOrders")}</h2>
                  <p>{t("purchaseOrdersSubtitle")}</p>
                </div>

                <button onClick={openCreatePurchaseOrder}>
                  {t("newOrder")}
                </button>
              </div>

              {message && <p className="success">{message}</p>}
              {error && <p className="error">{error}</p>}
            </>
          )}

          {activeView === "stock-movements" && (
            <>
              <div className="page-heading">
                <div>
                  <h2>{t("stockMovements")}</h2>
                  <p>{t("stockMovementsSubtitle")}</p>
                </div>

                <div className="page-actions">
                  <button
                    className="secondary-button"
                    onClick={() => openStockAction("adjustment")}
                  >
                    {t("adjustStock")}
                  </button>

                  <button onClick={() => openStockAction("movement")}>
                    {t("recordMovement")}
                  </button>
                </div>
              </div>

              {message && <p className="success">{message}</p>}
              {error && <p className="error">{error}</p>}
            </>
          )}

          {activeView === "sales" && (
            <>
              <div className="page-heading">
                <div>
                  <h2>{t("salesReport")}</h2>
                  <p>{t("salesSubtitle")}</p>
                </div>
              </div>

              {error && <p className="error">{error}</p>}

              <SalesReportView
                report={salesReport}
                fromDate={salesFromDate}
                toDate={salesToDate}
                loading={salesLoading}
                onFromDateChange={setSalesFromDate}
                onToDateChange={setSalesToDate}
                onApply={() => void loadSalesReport(1)}
                onClear={() => {
                  setSalesFromDate("");
                  setSalesToDate("");
                  void loadSalesReport(1, "", "");
                }}
                onPageChange={(nextPage) => void loadSalesReport(nextPage)}
              />
            </>
          )}

          {activeView === "audit-logs" && (
            <>
              <div className="page-heading">
                <div>
                  <h2>{t("auditLogs")}</h2>
                  <p>{t("auditSubtitle")}</p>
                </div>
              </div>

              {error && <p className="error">{error}</p>}
            </>
          )}

          {showForm && (
            <ProductModal
              editingProduct={editingProduct}
              form={form}
              categories={categories}
              loading={loading}
              onChange={setForm}
              onSubmit={handleSubmit}
              onClose={closeForm}
            />
          )}

          {showSupplierForm && (
            <SupplierModal
              editingSupplier={editingSupplier}
              form={supplierForm}
              loading={loading}
              onChange={setSupplierForm}
              onSubmit={handleSupplierSubmit}
              onClose={closeSupplierForm}
            />
          )}

          {supplierPerformance && (
            <SupplierPerformancePanel
              performance={supplierPerformance}
              onClose={() => setSupplierPerformance(null)}
            />
          )}

          {pendingDelete && (
            <ConfirmDialog
              title={
                pendingDelete.kind === "product"
                  ? t("deleteProductTitle")
                  : pendingDelete.kind === "supplier"
                    ? t("deleteSupplierTitle")
                    : t("deleteCategoryTitle")
              }
              message={t("deleteConfirm", { name: pendingDelete.item.name })}
              loading={deleting}
              onConfirm={() => void confirmDelete()}
              onCancel={() => setPendingDelete(null)}
            />
          )}

          {showCategoryForm && (
            <CategoryModal
              editingCategory={editingCategory}
              name={categoryName}
              loading={loading}
              onChange={setCategoryName}
              onSubmit={handleCategorySubmit}
              onClose={closeCategoryForm}
            />
          )}

          {showPurchaseOrderForm && (
            <PurchaseOrderCreateModal
              form={purchaseOrderForm}
              suppliers={suppliers}
              products={products}
              loading={loading}
              onChange={setPurchaseOrderForm}
              onSubmit={handlePurchaseOrderSubmit}
              onClose={() => setShowPurchaseOrderForm(false)}
            />
          )}

          {selectedPurchaseOrder && (
            <PurchaseOrderDetailPanel
              order={selectedPurchaseOrder}
              summary={purchaseOrderSummary}
              receipts={purchaseOrderReceipts}
              loading={purchaseOrderActionLoading}
              onReceive={() => void handleReceivePurchaseOrder()}
              onCancel={(reason) => void handleCancelPurchaseOrder(reason)}
              onClose={() => {
                setSelectedPurchaseOrder(null);
                setPurchaseOrderSummary(null);
                setPurchaseOrderReceipts([]);
              }}
            />
          )}

          {stockActionMode && (
            <StockActionModal
              mode={stockActionMode}
              form={stockActionForm}
              products={products}
              loading={loading}
              onChange={setStockActionForm}
              onSubmit={handleStockActionSubmit}
              onClose={() => setStockActionMode(null)}
            />
          )}

          {reconcileProduct && (
            <ReconcileModal
              product={reconcileProduct}
              form={reconcileForm}
              loading={loading}
              onChange={setReconcileForm}
              onSubmit={handleReconcileSubmit}
              onClose={() => setReconcileProduct(null)}
            />
          )}

          {activeView === "catalogue" && (
            <ProductTable
              products={products}
              categories={categories}
              page={page}
              totalPages={totalPages}
              loading={loading}
              onEdit={openEditForm}
              onDelete={(product) =>
                setPendingDelete({ kind: "product", item: product })
              }
              onReconcile={openReconcile}
              onPageChange={(nextPage) => void loadProducts(nextPage, search)}
            />
          )}

          {activeView === "suppliers" && (
            <SupplierTable
              suppliers={suppliers}
              loading={loading}
              onEdit={openEditSupplier}
              onDelete={(supplier) =>
                setPendingDelete({ kind: "supplier", item: supplier })
              }
              onViewPerformance={(supplier) =>
                void handleViewSupplierPerformance(supplier)
              }
            />
          )}

          {activeView === "categories" && (
            <CategoryTable
              categories={categories}
              loading={loading}
              onEdit={openEditCategory}
              onDelete={(category) =>
                setPendingDelete({ kind: "category", item: category })
              }
            />
          )}

          {activeView === "purchase-orders" && (
            <PurchaseOrderTable
              orders={purchaseOrders}
              pagination={purchaseOrdersPagination}
              status={purchaseOrderStatus}
              loading={purchaseOrdersLoading}
              onStatusChange={(status) => {
                setPurchaseOrderStatus(status);
                void loadPurchaseOrders(1, status);
              }}
              onOpen={(order) => void openPurchaseOrder(order)}
              onPageChange={(nextPage) =>
                void loadPurchaseOrders(nextPage, purchaseOrderStatus)
              }
            />
          )}

          {activeView === "stock-movements" && (
            <StockMovementTable
              movements={stockMovements}
              pagination={stockMovementsPagination}
              movementType={stockMovementType}
              loading={stockMovementsLoading}
              onTypeChange={(movementType) => {
                setStockMovementType(movementType);
                void loadStockMovements(1, movementType);
              }}
              onPageChange={(nextPage) =>
                void loadStockMovements(nextPage, stockMovementType)
              }
            />
          )}

          {activeView === "audit-logs" && (
            <AuditLogTable
              logs={auditLogs}
              action={auditAction}
              loading={auditLoading}
              onActionChange={(action) => {
                setAuditAction(action);
                void loadAuditLogs(1, action);
              }}
              onPageChange={(nextPage) =>
                void loadAuditLogs(nextPage, auditAction)
              }
            />
          )}
        </main>
      </div>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
