import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

import { PagoCreateDto, PagoUpdateDto, PagoResponseDto } from '../models/pago.models';

import { ReciboCreateDto, ReciboUpdateDto, ReciboResponseDto } from '../models/recibo.models';

@Injectable({
  providedIn: 'root',
})
export class FinanzasService {
  private readonly http = inject(HttpClient);

  private readonly pagoUrl = `${environment.apiUrl}/api/Pago`;
  private readonly reciboUrl = `${environment.apiUrl}/api/Recibo`;

  // =========================
  // PAGOS
  // =========================

  obtenerPagos(): Observable<PagoResponseDto[]> {
    return this.http.get<PagoResponseDto[]>(this.pagoUrl);
  }

  obtenerPago(id: number): Observable<PagoResponseDto> {
    return this.http.get<PagoResponseDto>(`${this.pagoUrl}/${id}`);
  }

  crearPago(dto: PagoCreateDto): Observable<PagoResponseDto> {
    return this.http.post<PagoResponseDto>(this.pagoUrl, dto);
  }

  actualizarPago(id: number, dto: PagoUpdateDto): Observable<PagoResponseDto> {
    return this.http.put<PagoResponseDto>(`${this.pagoUrl}/${id}`, dto);
  }

  eliminarPago(id: number): Observable<void> {
    return this.http.delete<void>(`${this.pagoUrl}/${id}`);
  }

  // =========================
  // RECIBOS
  // =========================

  obtenerRecibos(): Observable<ReciboResponseDto[]> {
    return this.http.get<ReciboResponseDto[]>(this.reciboUrl);
  }

  obtenerRecibo(id: number): Observable<ReciboResponseDto> {
    return this.http.get<ReciboResponseDto>(`${this.reciboUrl}/${id}`);
  }

  crearRecibo(dto: ReciboCreateDto): Observable<ReciboResponseDto> {
    return this.http.post<ReciboResponseDto>(this.reciboUrl, dto);
  }

  actualizarRecibo(id: number, dto: ReciboUpdateDto): Observable<ReciboResponseDto> {
    return this.http.put<ReciboResponseDto>(`${this.reciboUrl}/${id}`, dto);
  }

  eliminarRecibo(id: number): Observable<void> {
    return this.http.delete<void>(`${this.reciboUrl}/${id}`);
  }
}
