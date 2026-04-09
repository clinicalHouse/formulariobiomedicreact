import { apiRequest } from '../api/apiClient';
import type { AdminAreasResponse, AdminUsersResponse, CreateAreaResponse, AdminUserItem } from '../types/admin';

export function getAdminUsers(token: string | null) {
  return apiRequest<AdminUsersResponse>('/admin/users', { token });
}

export function getAdminAreas(token: string | null) {
  return apiRequest<AdminAreasResponse>('/admin/areas', { token });
}

export function createArea(token: string | null, nombre_area: string) {
  return apiRequest<CreateAreaResponse>('/admin/areas', {
    method: 'POST',
    token,
    body: { nombre_area },
  });
}

export function getAdminUserDetail(token: string | null, id: number) {
  return apiRequest<{ ok: true; data: AdminUserItem }>(`/admin/users?id=${id}`, { token });
}

export function createAdminUser(token: string | null, data: Partial<AdminUserItem> & { password?: string }) {
  return apiRequest<{ ok: true; message: string }>('/admin/users', {
    method: 'POST',
    token,
    body: data,
  });
}

export function updateAdminUser(token: string | null, id: number, data: Partial<AdminUserItem> & { password?: string }) {
  return apiRequest<{ ok: true; message: string }>('/admin/users', {
    method: 'PUT',
    token,
    body: { ...data, id },
  });
}
