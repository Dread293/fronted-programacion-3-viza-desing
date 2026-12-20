export interface PagoCreateDto {
  fecha?: string | null;
  monto: number;
  tipo: string;
  metodo: string;
  idPedido?: number | null;
}

export interface PagoUpdateDto {
  fecha?: string | null;
  monto: number;
  tipo: string;
  metodo: string;
  idPedido?: number | null;
}

export interface PagoResponseDto {
  idPago: number;
  fecha: string | null;
  monto: number | null;
  tipo: string | null;
  metodo: string | null;
  idPedido: number | null;
}
