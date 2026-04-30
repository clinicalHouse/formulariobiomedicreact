import { createContext, useContext, useEffect, useState, useCallback, useRef, type ReactNode } from 'react';
import { loginRequest } from '../services/authService';
import type { AuthUser } from '../types/auth';

type AuthContextValue = {
  token: string | null;
  user: AuthUser | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_KEY = 'biomedica_token';
const USER_KEY = 'biomedica_user';
const LOGIN_TS_KEY = 'biomedica_login_ts';

/** Duración máxima de sesión en milisegundos (24 horas) */
const SESSION_MAX_MS = 24 * 60 * 60 * 1000;

/**
 * Decodifica el payload de un JWT sin verificar la firma
 * (la verificación real ocurre en el backend).
 */
function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
}

/** Retorna true si el JWT ya expiró o la sesión excedió las 24 h */
function isSessionExpired(token: string): boolean {
  // 1) Verificar exp del JWT
  const payload = decodeJwtPayload(token);
  if (payload && typeof payload.exp === 'number') {
    if (payload.exp * 1000 < Date.now()) return true;
  }

  // 2) Verificar timestamp de login guardado
  const loginTs = window.localStorage.getItem(LOGIN_TS_KEY);
  if (loginTs) {
    const elapsed = Date.now() - Number(loginTs);
    if (elapsed >= SESSION_MAX_MS) return true;
  }

  return false;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
    window.localStorage.removeItem(LOGIN_TS_KEY);
  }, []);

  // Restaurar sesión al montar y verificar expiración
  useEffect(() => {
    const storedToken = window.localStorage.getItem(TOKEN_KEY);
    const storedUser = window.localStorage.getItem(USER_KEY);

    if (storedToken) {
      if (isSessionExpired(storedToken)) {
        // Token expirado → limpiar y forzar re-login
        logout();
        return;
      }
      setToken(storedToken);
    }

    if (storedUser) {
      setUser(JSON.parse(storedUser) as AuthUser);
    }
  }, [logout]);

  // Verificación periódica cada 60 segundos
  useEffect(() => {
    if (!token) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    intervalRef.current = setInterval(() => {
      if (isSessionExpired(token)) {
        logout();
      }
    }, 60_000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [token, logout]);

  async function login(username: string, password: string) {
    const response = await loginRequest(username, password);
    setToken(response.token);
    setUser(response.user);
    window.localStorage.setItem(TOKEN_KEY, response.token);
    window.localStorage.setItem(USER_KEY, JSON.stringify(response.user));
    window.localStorage.setItem(LOGIN_TS_KEY, String(Date.now()));
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }

  return context;
}
