import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { EquipoTallerCreateDto, EquipoTallerResponseDto } from '../models/equipos.models';

@Injectable({ providedIn: 'root' })
export class EquiposService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/api/EquipoTaller`;

  obtenerEquipos(incluirEliminados = false): Observable<EquipoTallerResponseDto[]> {
    let params = new HttpParams();
    if (incluirEliminados) params = params.set('incluirEliminados', 'true');
    return this.http.get<EquipoTallerResponseDto[]>(this.apiUrl, { params });
  }

  crearEquipo(dto: EquipoTallerCreateDto): Observable<EquipoTallerResponseDto> {
    return this.http.post<EquipoTallerResponseDto>(this.apiUrl, dto);
  }

  actualizarEquipo(idEquipo: number, dto: EquipoTallerCreateDto): Observable<EquipoTallerResponseDto> {
    return this.http.put<EquipoTallerResponseDto>(`${this.apiUrl}/${idEquipo}`, dto);
  }

  asignarResponsable(idEquipo: number, idUsuario: number): Observable<{ mensaje: string }> {
    return this.http.patch<{ mensaje: string }>(`${this.apiUrl}/${idEquipo}/responsable/${idUsuario}`, {});
  }

  eliminarEquipo(idEquipo: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${idEquipo}`);
  }
}

