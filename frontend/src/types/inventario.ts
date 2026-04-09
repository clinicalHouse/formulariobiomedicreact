export type InventarioItem = {
  id: number;
  nombre_equipo?: string;
  marca?: string;
  modelo?: string;
  serie?: string;
  registro_invima?: string;
  periodicidad_mantenimiento?: string;
  sede_id?: number;
  area_id?: number;
  area_nombre?: string;
  fecha_ingreso?: string;
};

export type InventarioResponse = {
  ok: true;
  data: {
    items: InventarioItem[];
    pagination: {
      page: number;
      per_page: number;
      total: number;
      total_pages: number;
    };
  };
};
