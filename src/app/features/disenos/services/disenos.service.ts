import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ArchivoAdjuntoResponseDto,
  DisenoCreateDto,
  DisenoResponseDto,
} from '../models/disenos.models';

@Injectable({ providedIn: 'root' })
export class DisenosService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/api/Diseno`;

  obtenerDisenos(): Observable<DisenoResponseDto[]> {
    return this.http.get<DisenoResponseDto[]>(this.apiUrl);
  }

  crearDiseno(dto: DisenoCreateDto): Observable<DisenoResponseDto> {
    return this.http.post<DisenoResponseDto>(this.apiUrl, dto);
  }

  actualizarDiseno(idDiseno: number, dto: DisenoCreateDto): Observable<DisenoResponseDto> {
    return this.http.patch<DisenoResponseDto>(`${this.apiUrl}/${idDiseno}`, dto);
  }

  asignarDisenador(idDiseno: number, idUsuario: number): Observable<{ mensaje: string }> {
    return this.http.patch<{ mensaje: string }>(`${this.apiUrl}/${idDiseno}/asignar-disenador/${idUsuario}`, {});
  }

  adjuntarArchivo(idDiseno: number, archivo: File, version?: number): Observable<ArchivoAdjuntoResponseDto> {
    const formData = new FormData();
    formData.append('archivo', archivo);
    if (version !== undefined) {
      formData.append('version', String(version));
    }
    return this.http.post<ArchivoAdjuntoResponseDto>(`${this.apiUrl}/${idDiseno}/archivos`, formData);
  }

  obtenerArchivos(idDiseno: number): Observable<ArchivoAdjuntoResponseDto[]> {
    return this.http.get<ArchivoAdjuntoResponseDto[]>(`${this.apiUrl}/${idDiseno}/archivos`);
  }

  eliminarDiseno(idDiseno: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${idDiseno}`);
  }

  fileUrl(rutaArchivo: string | null): string {
    if (!rutaArchivo) return '#';
    if (rutaArchivo.startsWith('http')) return rutaArchivo;
    return `${environment.apiUrl}${rutaArchivo}`;
  }
}

