export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: string;
  stock: number;
  category_id: number | null;
}

export interface ProductWithCategory extends Product {
  category_name: string | null;
}

export interface ProductListResponse {
  data: Product[];
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface CreateProductRequest {
  name: string;
  description: string | null;
  price: string;
  stock: number;
  category_id: number | null;
}

export interface UpdateProductRequest {
  name: string;
  description: string | null;
  price: string;
  category_id: number | null;
}
