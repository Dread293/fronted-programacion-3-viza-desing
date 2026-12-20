export interface DetalleCompraCreateDto {
  materialId: number;
  cantidad: number;
  precioUnitario: number;
}

export interface CompraCreateDto {
  numero: string;
  proveedorId: number;
  detalles: DetalleCompraCreateDto[];
}

// El backend treats null fields on PATCH as "no change" (see CompraService.ModificarCompra).
export interface CompraModifyDto {
  numero?: string | null;
  estado?: string | null;
  proveedorId?: number | null;
}

export interface DetalleCompraModifyDto {
  cantidad?: number | null;
  materialId?: number | null;
  precioUnitario?: number | null;
}

export interface DetalleCompraResponseDto {
  detalleCompraId: number;
  materialId: number;
  material: string | null;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface CompraResponseDto {
  compraId: number;
  numero: string;
  proveedorId: number;
  proveedorNombre: string;
  fechaCompra: string;
  estado: string;
  total: number;
  detalles: DetalleCompraResponseDto[];
}
