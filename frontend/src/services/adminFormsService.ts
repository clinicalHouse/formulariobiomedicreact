import { apiRequest } from '../api/apiClient';
import type {
  AdminFormsResponse,
  ResetUsersResponse,
  UpdateResetUserPayload,
  UpdateResetUserResponse,
  AdminFormDetailResponse,
  UpdateAdminFormPayload,
  UserSignaturesResponse,
} from '../types/adminForms';

export function getAdminForms(token: string | null, estado = '') {
  const query = estado ? `?estado=${encodeURIComponent(estado)}` : '';
  return apiRequest<AdminFormsResponse>(`/admin/forms${query}`, { token });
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
  return fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost/api/v1'}/admin_forms_review`, {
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
  return apiRequest<UserSignaturesResponse>('/user_signatures', { token });
}
