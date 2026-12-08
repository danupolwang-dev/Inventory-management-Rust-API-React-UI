export type PurchaseOrderStatus =
  | "PENDING"
  | "PARTIAL"
  | "RECEIVED"
  | "CANCELLED";

export interface PurchaseOrderListItem {
  id: number;
  supplier_id: number;
  supplier_name: string;
  created_by: number | null;
  status: string;
  created_at: string;
}

export interface PurchaseOrderPagination {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface PurchaseOrderListResponse {
  data: PurchaseOrderListItem[];
  pagination: PurchaseOrderPagination;
}

export interface PurchaseOrderDetailItem {
  id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  unit_cost: string;
  subtotal: string;
}

export interface PurchaseOrderFullDetail {
  id: number;
  supplier_id: number;
  supplier_name: string;
  created_by: number | null;
  status: string;
  created_at: string;
  total_amount: string;
  items: PurchaseOrderDetailItem[];
}

export interface CreatePurchaseOrderItem {
  product_id: number;
  quantity: number;
  unit_cost: string;
}

export interface CreatePurchaseOrderRequest {
  supplier_id: number;
  items: CreatePurchaseOrderItem[];
}

export interface ReceivePurchaseOrderItem {
  product_id: number;
  quantity: number;
}

export interface ReceivePurchaseOrderRequest {
  items: ReceivePurchaseOrderItem[];
}

export interface PurchaseOrderRemainingItem {
  purchase_order_item_id: number;
  product_id: number;
  product_name: string;
  ordered_quantity: number;
  received_quantity: number;
  remaining_quantity: number;
  unit_cost: string;
}

export interface PurchaseOrderSummary {
  id: number;
  supplier_id: number;
  supplier_name: string;
  status: string;
  created_at: string;
  total_items: number;
  total_ordered_quantity: number;
  total_received_quantity: number;
  total_remaining_quantity: number;
  items: PurchaseOrderRemainingItem[];
}

export interface PurchaseOrderReceiptHistoryItem {
  receipt_id: number;
  purchase_order_item_id: number;
  product_id: number;
  product_name: string;
  quantity: number;
}

export interface PurchaseOrderReceiptHistory {
  id: number;
  purchase_order_id: number;
  received_by: number | null;
  receiver_name: string | null;
  note: string | null;
  received_at: string;
  items: PurchaseOrderReceiptHistoryItem[];
}

export interface CancelPurchaseOrderRequest {
  reason?: string | null;
}

export interface CancelPurchaseOrderResponse {
  message: string;
  purchase_order_id: number;
  status: string;
}

export interface ReceivedOrderResponse {
  message: string;
  purchase_order_id: number;
  status: string;
}
