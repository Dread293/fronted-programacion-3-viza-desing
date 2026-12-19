export interface TipoTrabajoCreateDto {
  nombre: string;
  unidadMedida?: string | null;
  precioBase?: number | null;
  estado?: string | null;
}

export interface TipoTrabajoResponseDto {
  idTipoTrabajo: number;
  nombre: string | null;
  unidadMedida: string | null;
  precioBase: number | null;
  estado: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface OrdenTrabajoCreateDto {
  tipoTarea?: string | null;
  estado?: string | null;
  fechaAsignacion?: string | null;
  fechaFin?: string | null;
  avancePct?: number | null;
  idPedido?: number | null;
  idUsuarioAsigna?: number | null;
  idUsuarioEjecuta?: number | null;
}

export interface ActualizarAvanceOrdenDto {
  avancePct: number;
  estado?: string | null;
  fechaFin?: string | null;
}

export interface OrdenTrabajoResponseDto {
  idTarea: number;
  tipoTarea: string | null;
  estado: string | null;
  fechaAsignacion: string | null;
  fechaFin: string | null;
  avancePct: number | null;
  idPedido: number | null;
  idUsuarioAsigna: number | null;
  idUsuarioEjecuta: number | null;
  nombreEjecutor: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

