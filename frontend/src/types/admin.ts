export type AdminUserItem = {
  id: number;
  username: string;
  rol: string;
  area: string | null;
  sede: string | null;
  created_at: string;
};

export type AdminUsersResponse = {
  ok: true;
  data: {
    items: AdminUserItem[];
    total: number;
  };
};

export type AreaItem = {
  id: number;
  nombre_area: string;
};

export type AdminAreasResponse = {
  ok: true;
  data: {
    items: AreaItem[];
    total: number;
  };
};

export type CreateAreaResponse = {
  ok: true;
  message: string;
  data: AreaItem;
};
