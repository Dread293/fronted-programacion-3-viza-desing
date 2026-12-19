export interface ArchivoAdjuntoResponseDto {
  idArchivo: number;
  nombre: string | null;
  tipo: string | null;
  rutaArchivo: string | null;
  version: number | null;
  fechaCarga: string | null;
  idPedido: number | null;
  idDiseno: number | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface DisenoResponseDto {
  idDiseno: number;
  version: number | null;
  estado: string | null;
  fechaInicio: string | null;
  fechaAprobacion: string | null;
  observaciones: string | null;
  idPedido: number | null;
  idUsuarioDisenador: number | null;
  nombreDisenador: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  archivos: ArchivoAdjuntoResponseDto[];
}

export interface DisenoCreateDto {
  version?: number | null;
  estado?: string | null;
  fechaInicio?: string | null;
  fechaAprobacion?: string | null;
  observaciones?: string | null;
  idPedido?: number | null;
  idUsuarioDisenador?: number | null;
}

