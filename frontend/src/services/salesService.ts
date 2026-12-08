import api from "./api";

import type { SalesReportResponse } from "../types/salesReport";

interface SalesReportQuery {
  from_date?: string;
  to_date?: string;
  page?: number;
  limit?: number;
}

// READ: รายงานการขาย (สรุป + รายวัน + รายการขาย)
export async function getSalesReport(
  params: SalesReportQuery = {}
): Promise<SalesReportResponse> {
  const response = await api.get<SalesReportResponse>("/api/sales/report", {
    params,
  });

  return response.data;
}
