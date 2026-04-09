import { apiRequest } from '../api/apiClient';
import type {
  FormMetadataResponse,
  SubmitFormPayload,
  SubmitFormResponse,
} from '../types/formulario';

export function getFormularioMetadata(token: string | null) {
  return apiRequest<FormMetadataResponse>('/forms/meta', { token });
}

export function submitFormulario(token: string | null, payload: SubmitFormPayload) {
  return apiRequest<SubmitFormResponse>('/forms', {
    method: 'POST',
    token,
    body: payload,
  });
}
