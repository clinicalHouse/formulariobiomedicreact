import { apiRequest } from '../api/apiClient';
import type { ReportFilters, ReportResponse } from '../types/adminForms';

export function getAdminReport(token: string | null, filters: ReportFilters = {}) {
  const params = new URLSearchParams();

  if (filters.fecha) params.append('fecha', filters.fecha);
  if (filters.turno) params.append('turno', filters.turno);
  if (filters.area) params.append('area', filters.area);
  if (filters.responsable) params.append('responsable', filters.responsable);
  if (filters.orden_columna) params.append('orden_columna', filters.orden_columna);
  if (filters.orden_direccion) params.append('orden_direccion', filters.orden_direccion);
  if (filters.page) params.append('page', String(filters.page));
  if (filters.limit) params.append('limit', String(filters.limit));

  const query = params.toString();
  return apiRequest<ReportResponse>(`/admin/report${query ? `?${query}` : ''}`, { token });
}
