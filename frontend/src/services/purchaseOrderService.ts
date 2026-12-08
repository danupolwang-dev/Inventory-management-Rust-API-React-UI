import api from "./api";

import type {
  PurchaseOrderListResponse,
  PurchaseOrderFullDetail,
  CreatePurchaseOrderRequest,
  ReceivePurchaseOrderRequest,
  PurchaseOrderSummary,
  PurchaseOrderReceiptHistory,
  CancelPurchaseOrderRequest,
  CancelPurchaseOrderResponse,
  ReceivedOrderResponse,
} from "../types/purchaseOrder";

interface PurchaseOrderQuery {
  page?: number;
  limit?: number;
  supplier_id?: number;
  status?: string;
}

// READ: ดึงรายการใบสั่งซื้อ (รองรับ filter supplier/status และ pagination)
export async function getPurchaseOrders(
  params: PurchaseOrderQuery = {}
): Promise<PurchaseOrderListResponse> {
  const response = await api.get<PurchaseOrderListResponse>(
    "/api/purchase-orders",
    { params }
  );

  return response.data;
}

// READ: รายละเอียดใบสั่งซื้อพร้อมรายการสินค้า
export async function getPurchaseOrderById(
  id: number
): Promise<PurchaseOrderFullDetail> {
  const response = await api.get<PurchaseOrderFullDetail>(
    `/api/purchase-orders/${id}`
  );

  return response.data;
}

// CREATE: สร้างใบสั่งซื้อ
export async function createPurchaseOrder(
  data: CreatePurchaseOrderRequest
): Promise<unknown> {
  const response = await api.post("/api/purchase-orders", data);

  return response.data;
}

// UPDATE: รับสินค้าตามใบสั่งซื้อ (จำนวนต้องตรงกับที่สั่ง)
export async function receivePurchaseOrder(
  id: number,
  data: ReceivePurchaseOrderRequest
): Promise<ReceivedOrderResponse> {
  const response = await api.post<ReceivedOrderResponse>(
    `/api/purchase-orders/${id}/receive`,
    data
  );

  return response.data;
}

// READ: สรุปยอดสั่ง/รับ/คงเหลือของใบสั่งซื้อ
export async function getPurchaseOrderSummary(
  id: number
): Promise<PurchaseOrderSummary> {
  const response = await api.get<PurchaseOrderSummary>(
    `/api/purchase-orders/${id}/summary`
  );

  return response.data;
}

// READ: ประวัติการรับสินค้า
export async function getPurchaseOrderReceipts(
  id: number
): Promise<PurchaseOrderReceiptHistory[]> {
  const response = await api.get<PurchaseOrderReceiptHistory[]>(
    `/api/purchase-orders/${id}/receipts`
  );

  return response.data;
}

// UPDATE: ยกเลิกใบสั่งซื้อ (เฉพาะ PENDING)
export async function cancelPurchaseOrder(
  id: number,
  data: CancelPurchaseOrderRequest = {}
): Promise<CancelPurchaseOrderResponse> {
  const response = await api.post<CancelPurchaseOrderResponse>(
    `/api/purchase-orders/${id}/cancel`,
    data
  );

  return response.data;
}
