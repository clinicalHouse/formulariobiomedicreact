import { apiRequest } from '../api/apiClient';
import type { DashboardResponse, DashboardChartsResponse } from '../types/dashboard';

export function getDashboard(token: string | null, estado = '') {
  const query = estado ? `?estado=${encodeURIComponent(estado)}` : '';
  return apiRequest<DashboardResponse>(`/dashboard${query}`, { token });
}

export function getDashboardCharts(token: string | null) {
  return apiRequest<DashboardChartsResponse>('/admin/stats-charts', { token });
}
