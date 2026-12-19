import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ActualizarAvanceOrdenDto,
  OrdenTrabajoCreateDto,
  OrdenTrabajoResponseDto,
  TipoTrabajoCreateDto,
  TipoTrabajoResponseDto,
} from '../models/produccion.models';

@Injectable({ providedIn: 'root' })
export class ProduccionService {
  private readonly http = inject(HttpClient);
  private readonly ordenUrl = `${environment.apiUrl}/api/OrdenTrabajo`;
  private readonly tipoUrl = `${environment.apiUrl}/api/TipoTrabajo`;

  obtenerOrdenes(filtros?: {
    idPedido?: number;
    idUsuarioEjecuta?: number;
    estado?: string;
  }): Observable<OrdenTrabajoResponseDto[]> {
    let params = new HttpParams();
    if (filtros?.idPedido) params = params.set('idPedido', filtros.idPedido);
    if (filtros?.idUsuarioEjecuta) params = params.set('idUsuarioEjecuta', filtros.idUsuarioEjecuta);
    if (filtros?.estado) params = params.set('estado', filtros.estado);
    return this.http.get<OrdenTrabajoResponseDto[]>(this.ordenUrl, { params });
  }

  crearOrden(dto: OrdenTrabajoCreateDto): Observable<OrdenTrabajoResponseDto> {
    return this.http.post<OrdenTrabajoResponseDto>(this.ordenUrl, dto);
  }

  actualizarOrden(idTarea: number, dto: OrdenTrabajoCreateDto): Observable<OrdenTrabajoResponseDto> {
    return this.http.patch<OrdenTrabajoResponseDto>(`${this.ordenUrl}/${idTarea}`, dto);
  }

  asignarEjecutor(idTarea: number, idUsuario: number): Observable<{ mensaje: string }> {
    return this.http.patch<{ mensaje: string }>(`${this.ordenUrl}/${idTarea}/asignar-ejecutor/${idUsuario}`, {});
  }

  actualizarAvance(idTarea: number, dto: ActualizarAvanceOrdenDto): Observable<{ mensaje: string }> {
    return this.http.patch<{ mensaje: string }>(`${this.ordenUrl}/${idTarea}/avance`, dto);
  }

  eliminarOrden(idTarea: number): Observable<void> {
    return this.http.delete<void>(`${this.ordenUrl}/${idTarea}`);
  }

  obtenerTiposTrabajo(incluirInactivos = false): Observable<TipoTrabajoResponseDto[]> {
    let params = new HttpParams();
    if (incluirInactivos) params = params.set('incluirInactivos', 'true');
    return this.http.get<TipoTrabajoResponseDto[]>(this.tipoUrl, { params });
  }

  crearTipoTrabajo(dto: TipoTrabajoCreateDto): Observable<TipoTrabajoResponseDto> {
    return this.http.post<TipoTrabajoResponseDto>(this.tipoUrl, dto);
  }

  actualizarTipoTrabajo(id: number, dto: TipoTrabajoCreateDto): Observable<TipoTrabajoResponseDto> {
    return this.http.put<TipoTrabajoResponseDto>(`${this.tipoUrl}/${id}`, dto);
  }

  eliminarTipoTrabajo(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.tipoUrl}/${id}`);
  }
}

