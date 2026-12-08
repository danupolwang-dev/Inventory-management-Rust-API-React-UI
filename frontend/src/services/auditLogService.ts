import api from "./api";

import type { AuditLogResponse } from "../types/auditLog";

interface AuditLogQuery {
  user_id?: number;
  action?: string;
  entity_type?: string;
  page?: number;
  limit?: number;
}

// READ: รายการ audit logs (ADMIN เท่านั้น)
export async function getAuditLogs(
  params: AuditLogQuery = {}
): Promise<AuditLogResponse> {
  const response = await api.get<AuditLogResponse>("/api/audit-logs", {
    params,
  });

  return response.data;
}
