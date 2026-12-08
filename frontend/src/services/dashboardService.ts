
import api from "./api";

import type {
  DashboardStatistics,
  DashboardChartsResponse,
} from "../types/dashboard";

// ดึงข้อมูลสถิติ Dashboard
export async function getDashboardStatistics(): Promise<DashboardStatistics> {
  const response = await api.get<DashboardStatistics>(
    "/api/dashboard/statistics"
  );

  return response.data;
}

// ดึงข้อมูลกราฟ Dashboard
export async function getDashboardCharts(): Promise<DashboardChartsResponse> {
  const response = await api.get<DashboardChartsResponse>(
    "/api/dashboard/charts"
  );

  return response.data;
}
