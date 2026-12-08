import api from "./api";

import type {
  Product,
  ProductWithCategory,
  ProductListResponse,
  CreateProductRequest,
  UpdateProductRequest,
} from "../types/product";

// READ: ดึงรายการสินค้าพร้อมชื่อหมวดหมู่
export async function getProductsWithCategory(): Promise<
  ProductWithCategory[]
> {
  const response = await api.get<ProductWithCategory[]>(
    "/api/products-with-category"
  );

  return response.data;
}

// READ: ดึงรายการสินค้า
export async function getProducts(
  page = 1,
  limit = 10,
  search = ""
): Promise<ProductListResponse> {
  const response = await api.get<ProductListResponse>(
    "/api/products",
    {
      params: {
        page,
        limit,
        search: search || undefined,
      },
    }
  );

  return response.data;
}

// CREATE: เพิ่มสินค้า
export async function createProduct(
  data: CreateProductRequest
): Promise<Product> {
  const response = await api.post<Product>(
    "/api/products",
    data
  );

  return response.data;
}

// UPDATE: แก้ไขสินค้า
export async function updateProduct(
  id: number,
  data: UpdateProductRequest
): Promise<Product> {
  const response = await api.put<Product>(
    `/api/products/${id}`,
    data
  );

  return response.data;
}

// DELETE: ลบสินค้า
export async function deleteProduct(
  id: number
): Promise<void> {
  await api.delete(`/api/products/${id}`);
}
