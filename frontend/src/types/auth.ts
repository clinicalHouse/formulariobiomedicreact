export type AuthUser = {
  id: number;
  username: string;
  rol: string;
  area: string | null;
};

export type LoginResponse = {
  ok: true;
  token: string;
  user: AuthUser;
};

export function isDashboardUser(user: AuthUser | null) {
  if (!user) {
    return false;
  }

  return user.rol === 'supervisor' || user.username.toLowerCase() === 'sistemas';
}
