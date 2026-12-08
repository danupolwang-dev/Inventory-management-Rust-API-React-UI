import api from "./api";

import type {
  Supplier,
  CreateSupplierRequest,
  UpdateSupplierRequest,
  SupplierPerformance,
  SupplierRankingResponse,
} from "../types/supplier";

// READ: ดึงซัพพลายเออร์ทั้งหมด
export async function getSuppliers(): Promise<Supplier[]> {
  const response = await api.get<Supplier[]>("/api/suppliers");

  return response.data;
}

// READ: ดึงซัพพลายเออร์ตาม ID
export async function getSupplierById(id: number): Promise<Supplier> {
  const response = await api.get<Supplier>(`/api/suppliers/${id}`);

  return response.data;
}

// CREATE: เพิ่มซัพพลายเออร์
export async function createSupplier(
  data: CreateSupplierRequest
): Promise<Supplier> {
  const response = await api.post<Supplier>("/api/suppliers", data);

  return response.data;
}

// UPDATE: แก้ไขซัพพลายเออร์
export async function updateSupplier(
  id: number,
  data: UpdateSupplierRequest
): Promise<Supplier> {
  const response = await api.put<Supplier>(`/api/suppliers/${id}`, data);

  return response.data;
}

// DELETE: ลบซัพพลายเออร์
export async function deleteSupplier(id: number): Promise<void> {
  await api.delete(`/api/suppliers/${id}`);
}

// READ: ประสิทธิภาพซัพพลายเออร์ (ออเดอร์ / มูลค่า / อัตรารับของ)
export async function getSupplierPerformance(
  id: number
): Promise<SupplierPerformance> {
  const response = await api.get<SupplierPerformance>(
    `/api/suppliers/${id}/performance`
  );

  return response.data;
}

// READ: อันดับซัพพลายเออร์
export async function getSupplierRanking(
  sort = "purchase_value",
  page = 1,
  limit = 10
): Promise<SupplierRankingResponse> {
  const response = await api.get<SupplierRankingResponse>(
    "/api/suppliers/ranking",
    {
      params: {
        sort,
        page,
        limit,
      },
    }
  );

  return response.data;
}
