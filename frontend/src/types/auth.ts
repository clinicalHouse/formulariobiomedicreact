export type AuthUser = {
  id: number;
  username: string;
  rol: string;
  area: string | null;
  sede: string | null;
};

export type LoginResponse = {
  ok: true;
  token: string;
  user: AuthUser;
};

export function isSystemUser(user: AuthUser | null) {
  if (!user) {
    return false;
  }

  return user.username.toLowerCase() === 'sistemas';
}

export function isDashboardUser(user: AuthUser | null) {
  if (!user) {
    return false;
  }

  return isSystemUser(user) || user.rol === 'supervisor';
}

export function isLilianaPeralta(user: AuthUser | null) {
  if (!user) {
    return false;
  }

  return user.username.toUpperCase().trim() === 'LILIANA PERALTA';
}
