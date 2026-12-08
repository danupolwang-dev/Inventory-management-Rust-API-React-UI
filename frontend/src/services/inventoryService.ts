import api from "./api";

import type {
  LowStockResponse,
  InventoryValuationResponse,
  InventoryCountRequest,
  InventoryCountResponse,
} from "../types/inventory";

// READ: ดึงรายการสินค้าที่ต้องแจ้งเตือน
export async function getLowStockProducts(
  page = 1,
  limit = 10,
  level = "ALL"
): Promise<LowStockResponse> {
  const response = await api.get<LowStockResponse>(
    "/api/inventory/low-stock",
    {
      params: {
        page,
        limit,
        level,
      },
    }
  );

  return response.data;
}

// READ: ดึงมูลค่าสินค้าคงคลัง
export async function getInventoryValuation(
  page = 1,
  limit = 10
): Promise<InventoryValuationResponse> {
  const response = await api.get<InventoryValuationResponse>(
    "/api/inventory/valuation",
    {
      params: {
        page,
        limit,
      },
    }
  );

  return response.data;
}

// UPDATE: นับสต๊อกจริงและปรับให้ตรง (ต้องมี note)
export async function reconcileInventory(
  productId: number,
  data: InventoryCountRequest
): Promise<InventoryCountResponse> {
  const response = await api.post<InventoryCountResponse>(
    `/api/inventory/${productId}/reconcile`,
    data
  );

  return response.data;
}
