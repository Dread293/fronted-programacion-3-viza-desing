export interface DetallePedidoItemDto {
  descripcion?: string | null;
  cantidad?: number | null;
  ancho?: number | null;
  alto?: number | null;
  profundidad?: number | null;
  unidadMedida?: string | null;
  precioUnitario?: number | null;
  medidaCalculada?: number | null;
  subtotal?: number | null;
  idTipoTrabajo?: number | null;
}

export interface DetallePedidoResponseDto extends DetallePedidoItemDto {
  idDetalle: number;
}

export interface HistorialEstadoPedidoResponseDto {
  idHistorial: number;
  idPedido: number;
  idUsuario: number;
  estadoAnterior: string | null;
  estadoNuevo: string;
  fechaCambio: string;
  observacion: string | null;
}

export interface PedidoCreateDto {
  codigo?: string | null;
  fechaPedido?: string | null;
  fechaEntrega?: string | null;
  estado?: string | null;
  prioridad?: string | null;
  total?: number | null;
  saldo?: number | null;
  idCliente?: number | null;
  idSecretaria?: number | null;
  detalles: DetallePedidoItemDto[];
}

export interface PedidoModifyDto {
  codigo?: string | null;
  fechaPedido?: string | null;
  fechaEntrega?: string | null;
  prioridad?: string | null;
  total?: number | null;
  saldo?: number | null;
  idCliente?: number | null;
  idSecretaria?: number | null;
}

export interface PedidoCambiarEstadoDto {
  estadoNuevo: string;
  idUsuario: number;
  observacion?: string | null;
}

export interface PedidoResponseDto {
  idPedido: number;
  codigo: string | null;
  fechaPedido: string | null;
  fechaEntrega: string | null;
  estado: string | null;
  prioridad: string | null;
  total: number | null;
  saldo: number | null;
  diasRestantes: number | null;
  idCliente: number | null;
  idSecretaria: number | null;
  detalles: DetallePedidoResponseDto[];
  historial: HistorialEstadoPedidoResponseDto[];
}

export interface ProformaCreateDto {
  numero?: string | null;
  fechaEmision?: string | null;
  validezDias?: number | null;
  archivoPdf?: string | null;
  estado?: string | null;
  idPedido: number;
}

export interface ProformaModifyDto {
  numero?: string | null;
  fechaEmision?: string | null;
  validezDias?: number | null;
  archivoPdf?: string | null;
  estado?: string | null;
}

export interface ProformaResponseDto {
  idProforma: number;
  numero: string | null;
  fechaEmision: string | null;
  validezDias: number | null;
  archivoPdf: string | null;
  estado: string | null;
  idPedido: number | null;
}

