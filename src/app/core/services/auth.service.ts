import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CambiarContrasenaDto,
  LoginDto,
  LoginResponseDto,
  OAuthMeResponse,
  UsuarioSesionDto,
} from '../models/auth.models';

const TOKEN_KEY = 'viza_token';
const USER_KEY = 'viza_user';

interface JwtPayload {
  sub?: string;
  email?: string;
  name?: string;
  role?: string;
  exp?: number;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = environment.apiUrl;

  private readonly _token = signal<string | null>(this.readStoredToken());
  private readonly _user = signal<UsuarioSesionDto | null>(this.readStoredUser());

  readonly token = this._token.asReadonly();
  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => {
    const t = this._token();
    if (!t) return false;
    return !this.isTokenExpired(t);
  });

  readonly userRole = computed(() => this._user()?.rol ?? '');
  readonly userInitial = computed(() => {
    const r = this.userRole() || this._user()?.nombre || 'U';
    return r.charAt(0).toUpperCase();
  });
  readonly roleDisplayLabel = computed(() => {
    switch (this.userRole()) {
      case 'Administrador':
        return 'ADMINISTRADOR';
      case 'Secretaria':
        return 'SECRETARIA';
      case 'Disenador':
        return 'DISEÑADOR';
      case 'PersonalTaller':
        return 'PERSONAL DE TALLER';
      default:
        return this.userRole().toUpperCase() || 'USUARIO';
    }
  });

  /** RNF_06: Diseñador y PersonalTaller no deben ver precios, costos ni montos. */
  readonly canSeePrices = computed(() => {
    const role = this.userRole();
    return role === 'Administrador' || role === 'Secretaria';
  });

  readonly isAdmin = computed(() => this.userRole() === 'Administrador');

  login(dto: LoginDto): Observable<LoginResponseDto> {
    return this.http
      .post<LoginResponseDto>(`${this.apiUrl}/api/auth/login`, dto)
      .pipe(tap((res) => this.persistSession(res.token, res.usuario)));
  }

  cambiarContrasena(dto: CambiarContrasenaDto): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(`${this.apiUrl}/api/auth/cambiar-contrasena`, dto);
  }

  listarProveedoresOAuth(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/api/auth/oauth/proveedores`);
  }

  getOAuthLoginUrl(proveedor: string): string {
    return `${this.apiUrl}/api/auth/oauth/login/${encodeURIComponent(proveedor.toLowerCase())}`;
  }

  obtenerPerfilOAuth(): Observable<OAuthMeResponse> {
    return this.http.get<OAuthMeResponse>(`${this.apiUrl}/api/auth/oauth/me`);
  }

  completeOAuthLogin(token: string): UsuarioSesionDto | null {
    const payload = this.decodeJwt(token);
    if (!payload || this.isTokenExpired(token)) {
      return null;
    }
    const usuario: UsuarioSesionDto = {
      usuarioId: Number(payload.sub ?? 0),
      nombre: payload.name ?? null,
      correo: payload.email ?? null,
      rol: payload.role ?? null,
    };
    this.persistSession(token, usuario);
    return usuario;
  }

  hasRole(roles?: readonly string[]): boolean {
    if (!roles || roles.length === 0) return true;
    const current = this.userRole();
    return roles.includes(current);
  }

  logout(redirectToLogin = true): void {
    this._token.set(null);
    this._user.set(null);
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {
      // ignore
    }
    if (redirectToLogin) {
      this.router.navigate(['/login']);
    }
  }

  private persistSession(token: string, usuario: UsuarioSesionDto): void {
    this._token.set(token);
    this._user.set(usuario);
    try {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(usuario));
    } catch {
      // ignore
    }
  }

  private readStoredToken(): string | null {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      if (token && !this.isTokenExpired(token)) {
        return token;
      }
      if (token) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
      }
    } catch {
      // ignore
    }
    return null;
  }

  private readStoredUser(): UsuarioSesionDto | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as UsuarioSesionDto;
    } catch {
      return null;
    }
  }

  private decodeJwt(token: string): JwtPayload | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
      const json = decodeURIComponent(
        atob(padded)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(json) as JwtPayload;
    } catch {
      return null;
    }
  }

  private isTokenExpired(token: string): boolean {
    const payload = this.decodeJwt(token);
    if (!payload) return true;
    if (!payload.exp) return false;
    return Date.now() >= payload.exp * 1000;
  }
}

