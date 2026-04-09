import { apiRequest } from '../api/apiClient';
import type {
  FormOptionsResponse,
  ResponsableLookupResponse,
  SubmitFormPayload,
  SubmitFormResponse,
} from '../types/formulario';

export function getFormularioOptions() {
  return apiRequest<FormOptionsResponse>('/public/forms/options');
}

export function searchResponsables(query: string) {
  return apiRequest<ResponsableLookupResponse>(
    `/public/forms/responsables?query=${encodeURIComponent(query)}`,
  );
}

export function submitFormulario(payload: SubmitFormPayload) {
  return apiRequest<SubmitFormResponse>('/forms', {
    method: 'POST',
    body: payload,
  });
}
