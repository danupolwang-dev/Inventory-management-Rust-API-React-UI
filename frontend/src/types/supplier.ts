export interface Supplier {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
}

export interface CreateSupplierRequest {
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
}

export type UpdateSupplierRequest = CreateSupplierRequest;

export interface SupplierPerformance {
  supplier_id: number;
  supplier_name: string;
  total_purchase_orders: number;
  completed_purchase_orders: number;
  open_purchase_orders: number;
  cancelled_purchase_orders: number;
  total_order_value: string;
  ordered_quantity: number;
  received_quantity: number;
  receiving_rate: number;
}

export interface SupplierRankingItem {
  rank: number;
  supplier_id: number;
  supplier_name: string;
  total_purchase_orders: number;
  total_purchase_value: string;
  ordered_quantity: number;
  received_quantity: number;
  receiving_rate: number;
}

export interface SupplierRankingResponse {
  sort: string;
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  data: SupplierRankingItem[];
}
