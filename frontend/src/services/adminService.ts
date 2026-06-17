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

export function deleteAdminUser(token: string | null, id: number) {
  return apiRequest<{ ok: true; message: string }>(`/admin/users?id=${id}`, {
    method: 'DELETE',
    token,
  });
}

// SEDES
export function getAdminSedes(token: string | null) {
  return apiRequest<{ ok: true; data: { items: any[]; total: number } }>('/admin/sedes', { token });
}

export function getAdminSedeDetail(token: string | null, id: number) {
  return apiRequest<{ ok: true; data: any }>(`/admin/sedes?id=${id}`, { token });
}

export function createAdminSede(token: string | null, nombre_sede: string, area_ids: number[] = []) {
  return apiRequest<{ ok: true; message: string }>('/admin/sedes', {
    method: 'POST',
    token,
    body: { nombre_sede, area_ids },
  });
}

export function updateAdminSede(token: string | null, id: number, nombre_sede: string, area_ids: number[] = []) {
  return apiRequest<{ ok: true; message: string }>('/admin/sedes', {
    method: 'PUT',
    token,
    body: { id, nombre_sede, area_ids },
  });
}

export function deleteAdminSede(token: string | null, id: number) {
  return apiRequest<{ ok: true; message: string }>(`/admin/sedes?id=${id}`, {
    method: 'DELETE',
    token,
  });
}

export function getAdminStats(token: string | null) {
  return apiRequest<{ ok: true; data: any }>('/admin_stats', { token });
}

export function resolveResetRequest(token: string | null, id: number) {
  return apiRequest<{ ok: true; message: string }>('/admin_resolve_reset', {
    method: 'POST',
    token,
    body: { id },
  });
}
