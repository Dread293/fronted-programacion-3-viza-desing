export interface CategoriaMaterialCreateDto {
  nombre: string;
  descripcion?: string | null;
  estado: boolean;
}

export interface CategoriaMaterialResponseDto {
  idCategoria: number;
  nombre: string;
  descripcion: string | null;
  estado: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface MaterialCreateDto {
  nombre: string;
  descripcion?: string | null;
  unidad?: string | null;
  stockMinimo?: number | null;
  idCategoria: number;
}

export interface MaterialResponseDto {
  idMaterial: number;
  nombre: string | null;
  descripcion: string | null;
  unidad: string | null;
  stockActual: number | null;
  stockMinimo: number | null;
  idCategoria: number;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface AlmacenCreateDto {
  nombre: string;
  ubicacion?: string | null;
  responsable?: string | null;
  estado: boolean;
}

export interface AlmacenResponseDto {
  idAlmacen: number;
  nombre: string;
  ubicacion: string | null;
  responsable: string | null;
  estado: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface StockAlmacenResponseDto {
  idStock: number;
  idAlmacen: number;
  idMaterial: number;
  nombreMaterial: string | null;
  unidad: string | null;
  cantidad: number;
  stockMinimo: number;
}

export interface MovimientoInventarioCreateDto {
  tipo: 'Entrada' | 'Salida';
  cantidad: number;
  motivo?: string | null;
  idMaterial: number;
  idAlmacen: number;
  idTarea?: number | null;
  idUsuarioTaller?: number | null;
}

export interface MovimientoInventarioResponseDto {
  idMovimiento: number;
  tipo: string | null;
  cantidad: number | null;
  fecha: string | null;
  motivo: string | null;
  idMaterial: number | null;
  nombreMaterial: string | null;
  idAlmacen: number | null;
  nombreAlmacen: string | null;
  idTarea: number | null;
  idUsuarioTaller: number | null;
}

