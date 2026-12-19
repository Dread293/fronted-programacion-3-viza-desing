export interface UsuarioCargoDto {
  nivelAcceso?: string | null;
  zonaVentas?: string | null;
  metaMensual?: number | null;
  especialidad?: string | null;
  software?: string | null;
  turno?: string | null;
}

export interface UsuarioResponseDto {
  usuarioId: number;
  nombre: string | null;
  correo: string | null;
  telefono: string | null;
  estado: string | null;
  rolId: number | null;
  rol: string | null;
  ultimoAcceso: string | null;
  createdAt: string;
  cargo: UsuarioCargoDto | null;
}

export interface UsuarioCreateDto extends UsuarioCargoDto {
  nombre: string;
  correo: string;
  telefono?: string | null;
  contrasena: string;
  rolId: number;
}

export interface UsuarioModifyDto extends UsuarioCargoDto {
  nombre?: string | null;
  correo?: string | null;
  telefono?: string | null;
  estado?: string | null;
}

export interface UsuarioAsignarRolDto extends UsuarioCargoDto {
  rolId: number;
}

export interface RolResponseDto {
  rolId: number;
  nombre: string;
  totalUsuarios: number;
  createdAt: string;
}

export interface RolCreateDto {
  nombre: string;
}

export interface RolModifyDto {
  nombre?: string | null;
}

