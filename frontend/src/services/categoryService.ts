import api from "./api";

import type {
  Category,
  CreateCategoryRequest,
  UpdateCategoryRequest,
} from "../types/category";

// READ: ดึงหมวดหมู่ทั้งหมด
export async function getCategories(): Promise<Category[]> {
  const response = await api.get<Category[]>("/api/categories");

  return response.data;
}

// READ: ดึงหมวดหมู่ตาม ID
export async function getCategoryById(id: number): Promise<Category> {
  const response = await api.get<Category>(`/api/categories/${id}`);

  return response.data;
}

// CREATE: เพิ่มหมวดหมู่
export async function createCategory(
  data: CreateCategoryRequest
): Promise<Category> {
  const response = await api.post<Category>("/api/categories", data);

  return response.data;
}

// UPDATE: แก้ไขหมวดหมู่
export async function updateCategory(
  id: number,
  data: UpdateCategoryRequest
): Promise<Category> {
  const response = await api.put<Category>(
    `/api/categories/${id}`,
    data
  );

  return response.data;
}

// DELETE: ลบหมวดหมู่
export async function deleteCategory(id: number): Promise<void> {
  await api.delete(`/api/categories/${id}`);
}
