import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { AlertaCreateDto, AlertaUpdateDto, AlertaResponseDto } from '../models/alertas.models';

@Injectable({
  providedIn: 'root',
})
export class AlertasService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/api/alertas`;

  obtenerTodas(): Observable<AlertaResponseDto[]> {
    return this.http.get<AlertaResponseDto[]>(this.apiUrl);
  }

  obtenerPorId(id: number): Observable<AlertaResponseDto> {
    return this.http.get<AlertaResponseDto>(`${this.apiUrl}/${id}`);
  }

  crear(dto: AlertaCreateDto): Observable<AlertaResponseDto> {
    return this.http.post<AlertaResponseDto>(this.apiUrl, dto);
  }

  actualizar(id: number, dto: AlertaUpdateDto): Observable<AlertaResponseDto> {
    return this.http.put<AlertaResponseDto>(`${this.apiUrl}/${id}`, dto);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
