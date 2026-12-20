import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  CompraCreateDto,
  CompraModifyDto,
  CompraResponseDto,
  DetalleCompraModifyDto,
} from '../models/compras.models';

@Injectable({ providedIn: 'root' })
export class ComprasService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/api/Compra`;

  obtenerCompras(): Observable<CompraResponseDto[]> {
    return this.http.get<CompraResponseDto[]>(this.apiUrl);
  }

  obtenerCompra(idCompra: number): Observable<CompraResponseDto> {
    return this.http.get<CompraResponseDto>(`${this.apiUrl}/${idCompra}`);
  }

  crearCompra(dto: CompraCreateDto): Observable<CompraResponseDto> {
    return this.http.post<CompraResponseDto>(this.apiUrl, dto);
  }

  modificarCompra(idCompra: number, dto: CompraModifyDto): Observable<CompraResponseDto> {
    return this.http.patch<CompraResponseDto>(`${this.apiUrl}/${idCompra}`, dto);
  }

  modificarDetalle(
    idCompra: number,
    idDetalle: number,
    dto: DetalleCompraModifyDto,
  ): Observable<CompraResponseDto> {
    return this.http.patch<CompraResponseDto>(
      `${this.apiUrl}/${idCompra}/detalles/${idDetalle}`,
      dto,
    );
  }
}
