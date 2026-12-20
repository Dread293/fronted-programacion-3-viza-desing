import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import {
  NotificacionCreateDto,
  NotificacionUpdateDto,
  NotificacionResponseDto,
} from '../models/notificaciones.models';

@Injectable({
  providedIn: 'root',
})
export class NotificacionesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/api/notificaciones`;

  // Administrador: consultar todas las notificaciones.
  obtenerTodas(): Observable<NotificacionResponseDto[]> {
    return this.http.get<NotificacionResponseDto[]>(this.apiUrl);
  }

  // Usuario autenticado: consultar sus propias notificaciones.
  obtenerMisNotificaciones(): Observable<NotificacionResponseDto[]> {
    return this.http.get<NotificacionResponseDto[]>(`${this.apiUrl}/mis-notificaciones`);
  }

  // Consultar una notificación por ID.
  obtenerPorId(id: number): Observable<NotificacionResponseDto> {
    return this.http.get<NotificacionResponseDto>(`${this.apiUrl}/${id}`);
  }

  // Administrador: crear una notificación.
  crear(dto: NotificacionCreateDto): Observable<NotificacionResponseDto> {
    return this.http.post<NotificacionResponseDto>(this.apiUrl, dto);
  }

  // Administrador: actualizar una notificación.
  actualizar(id: number, dto: NotificacionUpdateDto): Observable<NotificacionResponseDto> {
    return this.http.put<NotificacionResponseDto>(`${this.apiUrl}/${id}`, dto);
  }

  // Usuario propietario: marcar su notificación como leída.
  marcarComoLeida(id: number): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/${id}/leida`, {});
  }

  // Administrador: eliminar una notificación.
  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
