export interface SalesSummary {
  total_sales: number;
  total_quantity: number;
  total_revenue: string;
}

export interface DailySalesItem {
  date: string;
  total_orders: number;
  total_quantity: number;
  total_revenue: string;
}

export interface SalesItem {
  sale_id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  total_price: string;
  created_at: string;
}

export interface SalesReportResponse {
  summary: SalesSummary;
  daily_sales: DailySalesItem[];
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  data: SalesItem[];
}
