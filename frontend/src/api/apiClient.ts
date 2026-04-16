export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost/api/v1';

/**
 * Resuelve la URL de una imagen, asegurando que apunte a la API si es una ruta relativa.
 */
export function getImageUrl(path: string | null | undefined): string {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  
  // Limpiar el prefijo v1 de la base de la API para obtener la raíz del servidor de archivos
  // Si la API_BASE_URL es https://api.co/api/v1, la raíz es https://api.co
  const apiRoot = API_BASE_URL.replace(/\/v1\/?$/, '');
  return `${apiRoot}/${path.replace(/^\//, '')}`;
}

export type ApiRequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string | null;
};

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'No se pudo completar la solicitud.');
  }

  return data as T;
}
