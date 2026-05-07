export type DashboardRow = {
  id: number;
  fecha: string;
  created_at: string;
  responsable: string;
  area: string | null;
  sede: string | null;
  turno: 'AM' | 'PM';
  estado: 'PENDIENTE' | 'COMPLETADO';
  observaciones: string | null;
};

export type DashboardResponse = {
  ok: true;
  data: {
    summary: {
      pendientes: number;
      completados: number;
      total: number;
    };
    table: {
      rows: DashboardRow[];
      page: number;
      per_page: number;
      total: number;
      total_pages: number;
    };
  };
};

// --- Chart Stats ---

export type ChartAreaItem = {
  area: string;
  total: number;
};

export type TopResponsableItem = {
  username: string;
  total: number;
  completados: number;
};

export type DashboardChartsResponse = {
  ok: true;
  data: {
    por_area: ChartAreaItem[];
    por_estado: { pendientes: number; completados: number };
    top_responsables: TopResponsableItem[];
  };
};
