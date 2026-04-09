import { apiRequest } from '../api/apiClient';
import type { LoginResponse } from '../types/auth';

export function loginRequest(username: string, password: string) {
  return apiRequest<LoginResponse>('/auth/login', {
    method: 'POST',
    body: { username, password },
  });
}
