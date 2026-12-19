import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ClienteConPedidosResponseDto,
  ClienteCreateDto,
  ClienteModifyDto,
  ClienteResponseDto,
} from '../models/clientes.models';

@Injectable({ providedIn: 'root' })
export class ClientesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/api/Cliente`;

  obtenerClientes(): Observable<ClienteResponseDto[]> {
    return this.http.get<ClienteResponseDto[]>(this.apiUrl);
  }

  obtenerCliente(idCliente: number): Observable<ClienteResponseDto> {
    return this.http.get<ClienteResponseDto>(`${this.apiUrl}/${idCliente}`);
  }

  crearCliente(dto: ClienteCreateDto): Observable<ClienteResponseDto> {
    return this.http.post<ClienteResponseDto>(this.apiUrl, dto);
  }

  modificarCliente(idCliente: number, dto: ClienteModifyDto): Observable<ClienteResponseDto> {
    return this.http.patch<ClienteResponseDto>(`${this.apiUrl}/${idCliente}`, dto);
  }

  eliminarCliente(idCliente: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${idCliente}`);
  }

  obtenerPedidosCliente(idCliente: number): Observable<ClienteConPedidosResponseDto> {
    return this.http.get<ClienteConPedidosResponseDto>(`${this.apiUrl}/${idCliente}/pedidos`);
  }
}

