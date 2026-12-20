export interface ProveedorResponseDto {
  proveedorId: number;
  nombre: string;
  tipoInsumo: string;
  telefono: string | null;
  correo: string | null;
  estado: string;
  createdAt: string;
}

export interface ProveedorCreateDto {
  nombre: string;
  tipoInsumo: string;
  telefono?: string | null;
  correo?: string | null;
}

export interface ProveedorModifyDto {
  nombre?: string | null;
  tipoInsumo?: string | null;
  telefono?: string | null;
  correo?: string | null;
}

export interface ProveedorMaterialResponseDto {
  proveedorMaterialId: number;
  materialId: number;
  nombreMaterial: string | null;
  precioCompra: number;
  fechaCompra: string;
}
