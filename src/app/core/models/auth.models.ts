export type UserRole = 'Administrador' | 'Secretaria' | 'Disenador' | 'PersonalTaller';

export interface LoginDto {
  correo: string;
  contrasena: string;
}

export interface CambiarContrasenaDto {
  contrasenaActual?: string | null;
  contrasenaNueva: string;
}

export interface UsuarioSesionDto {
  usuarioId: number;
  nombre: string | null;
  correo: string | null;
  rol: string | null;
}

export interface LoginResponseDto {
  token: string;
  usuario: UsuarioSesionDto;
}

export interface OAuthMeResponse {
  id: string | null;
  nombre: string | null;
  correo: string | null;
  rol: string | null;
}

