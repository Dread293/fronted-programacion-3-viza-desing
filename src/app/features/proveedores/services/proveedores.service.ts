import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ProveedorCreateDto,
  ProveedorMaterialResponseDto,
  ProveedorModifyDto,
  ProveedorResponseDto,
} from '../models/proveedores.models';

@Injectable({ providedIn: 'root' })
export class ProveedoresService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/api/Proveedor`;

  obtenerProveedores(): Observable<ProveedorResponseDto[]> {
    return this.http.get<ProveedorResponseDto[]>(this.apiUrl);
  }

  obtenerProveedor(idProveedor: number): Observable<ProveedorResponseDto> {
    return this.http.get<ProveedorResponseDto>(`${this.apiUrl}/${idProveedor}`);
  }

  crearProveedor(dto: ProveedorCreateDto): Observable<ProveedorResponseDto> {
    return this.http.post<ProveedorResponseDto>(this.apiUrl, dto);
  }

  modificarProveedor(
    idProveedor: number,
    dto: ProveedorModifyDto,
  ): Observable<ProveedorResponseDto> {
    return this.http.patch<ProveedorResponseDto>(`${this.apiUrl}/${idProveedor}`, dto);
  }

  eliminarProveedor(idProveedor: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${idProveedor}`);
  }

  obtenerMaterialesProveedor(idProveedor: number): Observable<ProveedorMaterialResponseDto[]> {
    return this.http.get<ProveedorMaterialResponseDto[]>(
      `${this.apiUrl}/${idProveedor}/materiales`,
    );
  }
}
