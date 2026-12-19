export interface ClienteResponseDto {
  idCliente: number;
  nombre: string | null;
  empresa: string | null;
  nitCi: string | null;
  telefono: string | null;
  correo: string | null;
  direccion: string | null;
  fechaRegistro: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface ClienteCreateDto {
  nombre?: string | null;
  empresa?: string | null;
  nitCi?: string | null;
  telefono?: string | null;
  correo?: string | null;
  direccion?: string | null;
}

export interface ClienteModifyDto extends ClienteCreateDto {}

export interface ClientePedidoResumenDto {
  idPedido: number;
  codigo: string | null;
  fechaPedido: string | null;
  fechaEntrega: string | null;
  estado: string | null;
  prioridad: string | null;
  total: number | null;
  saldo: number | null;
}

export interface ClienteConPedidosResponseDto {
  cliente: ClienteResponseDto;
  pedidos: ClientePedidoResumenDto[];
}

