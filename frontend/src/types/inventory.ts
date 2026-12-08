export interface LowStockItem {
  product_id: number;
  product_name: string;
  stock: number;
  alert_level: string;
}

export interface LowStockResponse {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  out_of_stock: number;
  critical: number;
  low_stock: number;
  data: LowStockItem[];
}

export interface InventoryValuationSummary {
  total_products: number;
  total_units: number;
  total_inventory_value: string;
}

export interface CategoryValuation {
  category_id: number | null;
  category_name: string;
  product_count: number;
  total_units: number;
  inventory_value: string;
}

export interface ProductValuation {
  product_id: number;
  product_name: string;
  category_name: string;
  stock: number;
  unit_price: string;
  inventory_value: string;
}

export interface InventoryValuationResponse {
  summary: InventoryValuationSummary;
  categories: CategoryValuation[];
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  products: ProductValuation[];
}

export interface InventoryCountRequest {
  actual_stock: number;
  note: string;
}

export interface InventoryCountResponse {
  product_id: number;
  product_name: string;
  previous_stock: number;
  actual_stock: number;
  difference: number;
  message: string;
}
