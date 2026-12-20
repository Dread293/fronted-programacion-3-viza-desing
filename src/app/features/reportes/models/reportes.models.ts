export interface PedidoProximoVencerResponseDto {
  codigo: string | null;
  cliente: string;
  fechaEntrega: string | null;
  diasRestantes: number;
  prioridad: string | null;
  estado: string | null;
  total: number;
  saldo: number;
}

export interface VentasPeriodoResponseDto {
  periodo: string;
  cantidadPedidos: number;
  totalFacturado: number;
  saldoPendiente: number;
}

export interface IngresosPeriodoResponseDto {
  periodo: string;
  cantidadPagos: number;
  totalIngresos: number;
}

export interface PagosMetodoTipoResponseDto {
  metodo: string;
  tipo: string;
  cantidad: number;
  total: number;
  porcentaje: number;
}

export interface ComprasPeriodoEstadoResponseDto {
  periodo: string;
  estado: string;
  cantidadCompras: number;
  total: number;
}

export interface StockMaterialAlmacenResponseDto {
  almacenId: number;
  almacen: string;
  materialId: number;
  material: string | null;
  categoria: string;
  unidad: string | null;
  cantidad: number;
  stockMinimo: number;
  bajoStock: boolean;
}

export interface MaterialBajoStockMinimoResponseDto {
  materialId: number;
  material: string | null;
  categoria: string;
  unidad: string | null;
  stockActual: number;
  stockMinimo: number;
  deficit: number;
}
