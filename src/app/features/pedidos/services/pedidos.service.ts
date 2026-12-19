import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  DetallePedidoItemDto,
  DetallePedidoResponseDto,
  HistorialEstadoPedidoResponseDto,
  PedidoCambiarEstadoDto,
  PedidoCreateDto,
  PedidoModifyDto,
  PedidoResponseDto,
  ProformaCreateDto,
  ProformaModifyDto,
  ProformaResponseDto,
} from '../models/pedidos.models';

@Injectable({ providedIn: 'root' })
export class PedidosService {
  private readonly http = inject(HttpClient);
  private readonly pedidoUrl = `${environment.apiUrl}/api/Pedido`;
  private readonly proformaUrl = `${environment.apiUrl}/api/Proforma`;

  obtenerPedidos(): Observable<PedidoResponseDto[]> {
    return this.http.get<PedidoResponseDto[]>(this.pedidoUrl);
  }

  obtenerPedido(idPedido: number): Observable<PedidoResponseDto> {
    return this.http.get<PedidoResponseDto>(`${this.pedidoUrl}/${idPedido}`);
  }

  crearPedido(dto: PedidoCreateDto): Observable<PedidoResponseDto> {
    return this.http.post<PedidoResponseDto>(this.pedidoUrl, dto);
  }

  modificarPedido(idPedido: number, dto: PedidoModifyDto): Observable<PedidoResponseDto> {
    return this.http.patch<PedidoResponseDto>(`${this.pedidoUrl}/${idPedido}`, dto);
  }

  eliminarPedido(idPedido: number): Observable<void> {
    return this.http.delete<void>(`${this.pedidoUrl}/${idPedido}`);
  }

  cambiarEstado(idPedido: number, dto: PedidoCambiarEstadoDto): Observable<HistorialEstadoPedidoResponseDto> {
    return this.http.patch<HistorialEstadoPedidoResponseDto>(`${this.pedidoUrl}/${idPedido}/estado`, dto);
  }

  agregarDetalle(idPedido: number, dto: DetallePedidoItemDto): Observable<DetallePedidoResponseDto> {
    return this.http.post<DetallePedidoResponseDto>(`${this.pedidoUrl}/${idPedido}/detalles`, dto);
  }

  eliminarDetalle(idPedido: number, idDetalle: number): Observable<void> {
    return this.http.delete<void>(`${this.pedidoUrl}/${idPedido}/detalles/${idDetalle}`);
  }

  // Proformas
  obtenerProformas(): Observable<ProformaResponseDto[]> {
    return this.http.get<ProformaResponseDto[]>(this.proformaUrl);
  }

  crearProforma(dto: ProformaCreateDto): Observable<ProformaResponseDto> {
    return this.http.post<ProformaResponseDto>(this.proformaUrl, dto);
  }

  modificarProforma(idProforma: number, dto: ProformaModifyDto): Observable<ProformaResponseDto> {
    return this.http.patch<ProformaResponseDto>(`${this.proformaUrl}/${idProforma}`, dto);
  }
}

