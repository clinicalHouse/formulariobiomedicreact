import { apiRequest } from '../../../api/apiClient';
import type { InventarioResponse } from '../../../types/inventario';

export function getInventario(token: string | null) {
  return apiRequest<InventarioResponse>('/inventario', {
    token,
  });
}
