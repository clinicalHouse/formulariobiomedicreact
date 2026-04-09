import { apiRequest } from '../api/apiClient';
import type { DashboardResponse } from '../types/dashboard';

export function getDashboard(token: string | null, estado = '') {
  const query = estado ? `?estado=${encodeURIComponent(estado)}` : '';
  return apiRequest<DashboardResponse>(`/dashboard${query}`, { token });
}
