export interface AlertaCreateDto {
  tipo: string;
  nivelUrgencia: string;
  estado?: string | null;
  idPedido?: number | null;
}

export interface AlertaUpdateDto {
  tipo: string;
  nivelUrgencia: string;
  estado: string;
  idPedido?: number | null;
}

export interface AlertaResponseDto {
  idAlerta: number;
  tipo: string | null;
  nivelUrgencia: string | null;
  fechaGeneracion: string | null;
  estado: string | null;
  idPedido: number | null;
}
