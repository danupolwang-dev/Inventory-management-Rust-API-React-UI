
export interface DashboardStatistics {
  total_products: number;
  out_of_stock_products: number;
  low_stock_products: number;
  total_suppliers: number;
  total_purchase_orders: number;
  pending_purchase_orders: number;
  total_inventory_value: string;
  total_stock_in: number;
  total_stock_out: number;
}

export interface StockMovementChartItem {
  date: string;
  stock_in: number;
  stock_out: number;
}

export interface PurchaseOrderStatusChartItem {
  status: string;
  total: number;
}

export interface DashboardChartsResponse {
  stock_movements: StockMovementChartItem[];
  purchase_order_status: PurchaseOrderStatusChartItem[];
}
