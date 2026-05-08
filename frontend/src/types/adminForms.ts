export type AdminFormItem = {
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

export type AdminFormsPagination = {
  total: number;
  page: number;
  limit: number;
  pages: number;
};

export type AdminFormsResponse = {
  ok: true;
  data: {
    items: AdminFormItem[];
    total: number;
    pagination: AdminFormsPagination;
  };
};

export type ResetUserItem = {
  id: number;
  username: string;
  rol: string;
  area: string | null;
};

export type ResetUsersResponse = {
  ok: true;
  data: {
    items: ResetUserItem[];
  };
};

export type UpdateResetUserPayload = {
  user_id: number;
  new_username: string;
  new_password: string;
};

export type UpdateResetUserResponse = {
  ok: true;
  message: string;
};

export type AdminFormDetail = {
  id: number;
  fecha: string;
  created_at: string;
  turno: 'AM' | 'PM';
  estado: 'PENDIENTE' | 'COMPLETADO';
  supervisor_firma: string | null;
  supervisor_observaciones: string | null;
  responsable: {
    id: number;
    nombre: string;
  };
  area: {
    id: number;
    nombre: string;
  };
  sede: {
    id: number;
    nombre: string;
  };
};

export type AdminFormDetailResponse = {
  ok: true;
  data: AdminFormDetail;
};

export type UpdateAdminFormPayload = {
  id: number;
  estado: 'PENDIENTE' | 'COMPLETADO';
  observaciones: string;
  firma: string;
};

export type UserSignatureItem = {
  id: number;
  ruta_firma: string;
  created_at: string;
};

export type UserSignaturesResponse = {
  ok: true;
  data: {
    items: UserSignatureItem[];
    total: number;
  };
};

// --- Informe de Actividades ---

export type ReportItem = {
  fecha: string;
  turno: 'AM' | 'PM';
  area: string | null;
  responsable: string;
  created_at: string;
};

export type ReportFilters = {
  fecha?: string;
  turno?: string;
  area?: string;
  responsable?: string;
  orden_columna?: 'fecha' | 'created_at';
  orden_direccion?: 'ASC' | 'DESC';
  page?: number;
  limit?: number;
};

export type ReportAreaOption = {
  id: number;
  nombre: string;
};

export type ReportPagination = {
  total: number;
  page: number;
  limit: number;
  pages: number;
};

export type ReportResponse = {
  ok: true;
  data: {
    items: ReportItem[];
    pagination: ReportPagination;
    areas: ReportAreaOption[];
  };
};

// --- Aprobación masiva ---

export type BulkReviewResponse = {
  ok: true;
  message: string;
  data: {
    affected: number;
    firma: string;
  };
};
