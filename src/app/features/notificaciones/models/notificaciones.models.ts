export interface NotificacionCreateDto {
  tipo: string;
  mensaje: string;
  idPedido?: number | null;
  idUsuario: number;
}

export interface NotificacionUpdateDto {
  tipo: string;
  mensaje: string;
  idPedido?: number | null;
}

export interface NotificacionResponseDto {
  idNotificacion: number;
  tipo: string | null;
  mensaje: string | null;
  fecha: string | null;
  leido: boolean;
  idPedido: number | null;
  idUsuario: number | null;
}
