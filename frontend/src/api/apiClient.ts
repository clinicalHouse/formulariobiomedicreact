export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost/api/v1';

/**
 * Resuelve la URL de una imagen, asegurando que apunte al servidor de archivos
 * del hosting (raíz del dominio) si es una ruta relativa.
 *
 * Las firmas se guardan en la BD como rutas relativas (e.g. "uploads/abc_firma.png")
 * y están servidas desde la raíz del dominio del hosting PHP, no desde /api/v1.
 */
export function getImageUrl(path: string | null | undefined): string {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  
  // Quitar /api/v1 completo para obtener la raíz del hosting PHP
  // Si API_BASE_URL es https://formulariobiomedica.clinicalhouse.co/api/v1
  // la raíz del sitio es https://formulariobiomedica.clinicalhouse.co
  const siteRoot = API_BASE_URL.replace(/\/api\/v1\/?$/, '');
  return `${siteRoot}/${path.replace(/^\//, '')}`;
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
    // Si el backend rechaza con 401 (token expirado / inválido),
    // limpiar la sesión local y redirigir al login automáticamente.
    if (response.status === 401) {
      window.localStorage.removeItem('biomedica_token');
      window.localStorage.removeItem('biomedica_user');
      window.localStorage.removeItem('biomedica_login_ts');
      window.location.href = '/login';
      // Lanzar igualmente para cortar la cadena de promesas
      throw new Error('Sesión expirada. Redirigiendo al login...');
    }

    throw new Error(data.message || 'No se pudo completar la solicitud.');
  }

  return data as T;
}
