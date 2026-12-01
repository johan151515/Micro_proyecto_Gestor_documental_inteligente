import { apiRequest } from "./apiClient";

export interface ApiAuditLog {
  id: number;
  usuario_id?: number | null;
  usuario_correo?: string | null;
  accion: string;
  entidad: string;
  entidad_id?: number | null;
  detalle?: string | null;
  ip_address?: string | null;
  fecha_creacion: string;
}

export const auditService = {
  async listLogs(skip = 0, limit = 50): Promise<ApiAuditLog[]> {
    return apiRequest<ApiAuditLog[]>(`/audit/logs?skip=${skip}&limit=${limit}`);
  },
};
