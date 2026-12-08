export interface AuditLog {
  id: number;
  user_id: number | null;
  action: string;
  entity_type: string;
  entity_id: number | null;
  description: string | null;
  old_values: unknown;
  new_values: unknown;
  created_at: string;
}

export interface AuditLogResponse {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  data: AuditLog[];
}
