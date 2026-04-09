export type Sede = {
  id: number;
  nombre_sede: string;
};

export type Area = {
  id: number;
  nombre_area: string;
};

export type Responsable = {
  id: number;
  username: string;
  area: string | null;
};

export type FormMetadataResponse = {
  ok: true;
  data: {
    sedes: Sede[];
    areas: Area[];
    usuarios: Responsable[];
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
  submitted_by: {
    username: string;
    rol: string;
  };
};
