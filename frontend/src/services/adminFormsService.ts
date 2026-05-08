import { apiRequest, API_BASE_URL } from '../api/apiClient';
import type {
  AdminFormsResponse,
  ResetUsersResponse,
  UpdateResetUserPayload,
  UpdateResetUserResponse,
  AdminFormDetailResponse,
  UpdateAdminFormPayload,
  UserSignaturesResponse,
  BulkReviewResponse,
} from '../types/adminForms';

export function getAdminForms(token: string | null, estado = '', page = 1, limit = 15) {
  const params = new URLSearchParams();
  if (estado) params.append('estado', estado);
  params.append('page', String(page));
  params.append('limit', String(limit));

  return apiRequest<AdminFormsResponse>(`/admin/forms?${params.toString()}`, { token });
}

export function searchResetUsers(token: string | null, query: string) {
  return apiRequest<ResetUsersResponse>(`/admin/reset-users?query=${encodeURIComponent(query)}`, {
    token,
  });
}

export function updateResetUser(token: string | null, payload: UpdateResetUserPayload) {
  return apiRequest<UpdateResetUserResponse>('/admin/reset-users', {
    method: 'PUT',
    token,
    body: payload,
  });
}

export function getAdminFormDetail(token: string | null, id: number) {
  return apiRequest<AdminFormDetailResponse>(`/admin/forms?id=${id}`, { token });
}

export function updateAdminForm(token: string | null, payload: UpdateAdminFormPayload) {
  return apiRequest<{ ok: boolean; message: string }>('/admin/forms', {
    method: 'PUT',
    token,
    body: payload,
  });
}

export function submitFormReviewWithSignature(token: string | null, formData: FormData) {
  return fetch(`${API_BASE_URL}/admin/forms/review`, {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  }).then(async (res) => {
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Error en la revision');
    return data;
  });
}

export function getUserSignatures(token: string | null) {
  return apiRequest<UserSignaturesResponse>('/user-signatures', { token });
}

export function bulkReviewForms(token: string | null, observaciones: string) {
  return apiRequest<BulkReviewResponse>('/admin/forms/bulk-review', {
    method: 'POST',
    token,
    body: { observaciones },
  });
}
