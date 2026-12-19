import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  RolCreateDto,
  RolModifyDto,
  RolResponseDto,
  UsuarioAsignarRolDto,
  UsuarioCreateDto,
  UsuarioModifyDto,
  UsuarioResponseDto,
} from '../models/usuarios.models';

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly http = inject(HttpClient);
  private readonly usuariosUrl = `${environment.apiUrl}/api/Usuario`;
  private readonly rolesUrl = `${environment.apiUrl}/api/Rol`;

  obtenerUsuarios(rolId?: number | null): Observable<UsuarioResponseDto[]> {
    let params = new HttpParams();
    if (rolId) {
      params = params.set('rolId', rolId);
    }
    return this.http.get<UsuarioResponseDto[]>(this.usuariosUrl, { params });
  }

  obtenerUsuario(id: number): Observable<UsuarioResponseDto> {
    return this.http.get<UsuarioResponseDto>(`${this.usuariosUrl}/${id}`);
  }

  crearUsuario(dto: UsuarioCreateDto): Observable<UsuarioResponseDto> {
    return this.http.post<UsuarioResponseDto>(this.usuariosUrl, dto);
  }

  modificarUsuario(id: number, dto: UsuarioModifyDto): Observable<UsuarioResponseDto> {
    return this.http.patch<UsuarioResponseDto>(`${this.usuariosUrl}/${id}`, dto);
  }

  asignarRol(id: number, dto: UsuarioAsignarRolDto): Observable<UsuarioResponseDto> {
    return this.http.patch<UsuarioResponseDto>(`${this.usuariosUrl}/${id}/rol`, dto);
  }

  eliminarUsuario(id: number): Observable<void> {
    return this.http.delete<void>(`${this.usuariosUrl}/${id}`);
  }

  obtenerRoles(): Observable<RolResponseDto[]> {
    return this.http.get<RolResponseDto[]>(this.rolesUrl);
  }

  crearRol(dto: RolCreateDto): Observable<RolResponseDto> {
    return this.http.post<RolResponseDto>(this.rolesUrl, dto);
  }

  modificarRol(id: number, dto: RolModifyDto): Observable<RolResponseDto> {
    return this.http.patch<RolResponseDto>(`${this.rolesUrl}/${id}`, dto);
  }

  eliminarRol(id: number): Observable<void> {
    return this.http.delete<void>(`${this.rolesUrl}/${id}`);
  }
}

