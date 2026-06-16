export type Sede = {
  id: number;
  nombre_sede: string;
  areas?: number[];
};

export type Area = {
  id: number;
  nombre_area: string;
};

export type ResponsableLookupItem = {
  id: number;
  username: string;
  area: string;
};

export type FormOptionsResponse = {
  ok: true;
  data: {
    sedes: Sede[];
    areas: Area[];
  };
};

export type ResponsableLookupResponse = {
  ok: true;
  data: {
    items: ResponsableLookupItem[];
  };
};

export type SubmitFormPayload = {
  fecha: string;
  responsable: number;
  sede_id: number;
  aseo_rutinario: 'AM' | 'PM';
  areas: number[];
};

export type SubmitFormResponse = {
  ok: true;
  message: string;
};
