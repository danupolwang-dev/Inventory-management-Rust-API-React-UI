import api from "./api";

import type {
  StockMovementHistoryResponse,
  CreateStockMovementRequest,
  StockAdjustmentRequest,
} from "../types/stockMovement";

interface StockMovementQuery {
  page?: number;
  limit?: number;
  product_id?: number;
  movement_type?: string;
}

// READ: ประวัติการเคลื่อนไหวสต๊อก
export async function getStockMovements(
  params: StockMovementQuery = {}
): Promise<StockMovementHistoryResponse> {
  const response = await api.get<StockMovementHistoryResponse>(
    "/api/stock-movements",
    { params }
  );

  return response.data;
}

// CREATE: บันทึกการเคลื่อนไหวแบบ IN/OUT
export async function createStockMovement(
  data: CreateStockMovementRequest
): Promise<unknown> {
  const response = await api.post("/api/stock-movements", data);

  return response.data;
}

// UPDATE: ปรับสต๊อกให้ตรงกับจำนวนจริง
export async function adjustStock(
  data: StockAdjustmentRequest
): Promise<unknown> {
  const response = await api.post("/api/stock-movements/adjust", data);

  return response.data;
}
