export interface EquipoTallerCreateDto {
  codigo: string;
  nombre: string;
  marca?: string | null;
  fechaAdquisicion?: string | null;
  estado: string;
  descripcion?: string | null;
  idUsuarioResponsable?: number | null;
}

export interface EquipoTallerResponseDto {
  idEquipo: number;
  codigo: string;
  nombre: string;
  marca: string | null;
  fechaAdquisicion: string | null;
  estado: string;
  descripcion: string | null;
  idUsuarioResponsable: number | null;
  nombreResponsable: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

