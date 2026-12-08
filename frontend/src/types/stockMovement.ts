export interface StockMovement {
  id: number;
  product_id: number;
  user_id: number;
  movement_type: string;
  quantity: number;
  note: string | null;
  created_at: string;
}

export interface StockMovementHistory {
  id: number;
  product_id: number;
  product_name: string;
  user_id: number | null;
  user_name: string | null;
  movement_type: string;
  quantity: number;
  reference_type: string | null;
  reference_id: number | null;
  note: string | null;
  created_at: string;
}

export interface StockMovementPagination {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface StockMovementHistoryResponse {
  data: StockMovementHistory[];
  pagination: StockMovementPagination;
}

export interface CreateStockMovementRequest {
  product_id: number;
  movement_type: string;
  quantity: number;
  note: string | null;
}

export interface StockAdjustmentRequest {
  product_id: number;
  actual_stock: number;
  note: string | null;
}
