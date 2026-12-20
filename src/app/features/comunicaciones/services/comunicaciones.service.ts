import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

import {
  EnvioComunicacionCreateDto,
  EnvioComunicacionUpdateDto,
  EnvioComunicacionResponseDto,
} from '../models/envio-comunicacion.models';

@Injectable({
  providedIn: 'root',
})
export class ComunicacionesService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/api/EnvioComunicacion`;

  obtenerEnvios(): Observable<EnvioComunicacionResponseDto[]> {
    return this.http.get<EnvioComunicacionResponseDto[]>(this.apiUrl);
  }

  obtenerEnvio(id: number): Observable<EnvioComunicacionResponseDto> {
    return this.http.get<EnvioComunicacionResponseDto>(`${this.apiUrl}/${id}`);
  }

  crearEnvio(dto: EnvioComunicacionCreateDto): Observable<EnvioComunicacionResponseDto> {
    return this.http.post<EnvioComunicacionResponseDto>(this.apiUrl, dto);
  }

  actualizarEnvio(
    id: number,
    dto: EnvioComunicacionUpdateDto,
  ): Observable<EnvioComunicacionResponseDto> {
    return this.http.put<EnvioComunicacionResponseDto>(`${this.apiUrl}/${id}`, dto);
  }

  marcarComoLeido(id: number): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/${id}/leido`, {});
  }

  eliminarEnvio(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
