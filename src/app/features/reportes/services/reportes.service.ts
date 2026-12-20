import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ComprasPeriodoEstadoResponseDto,
  IngresosPeriodoResponseDto,
  MaterialBajoStockMinimoResponseDto,
  PagosMetodoTipoResponseDto,
  PedidoProximoVencerResponseDto,
  StockMaterialAlmacenResponseDto,
  VentasPeriodoResponseDto,
} from '../models/reportes.models';

@Injectable({ providedIn: 'root' })
export class ReportesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/api/Reportes`;

  obtenerPedidosProximosVencer(dias: number | null): Observable<PedidoProximoVencerResponseDto[]> {
    return this.http.get<PedidoProximoVencerResponseDto[]>(
      `${this.apiUrl}/pedidos-proximos-vencer`,
      { params: this.clean({ dias }) },
    );
  }

  obtenerVentasPeriodo(
    desde: string | null,
    hasta: string | null,
    agrupacion: string,
  ): Observable<VentasPeriodoResponseDto[]> {
    return this.http.get<VentasPeriodoResponseDto[]>(`${this.apiUrl}/ventas-periodo`, {
      params: this.clean({ desde, hasta, agrupacion }),
    });
  }

  obtenerIngresosPeriodo(
    desde: string | null,
    hasta: string | null,
    agrupacion: string,
  ): Observable<IngresosPeriodoResponseDto[]> {
    return this.http.get<IngresosPeriodoResponseDto[]>(`${this.apiUrl}/ingresos-periodo`, {
      params: this.clean({ desde, hasta, agrupacion }),
    });
  }

  obtenerPagosMetodoTipo(
    desde: string | null,
    hasta: string | null,
  ): Observable<PagosMetodoTipoResponseDto[]> {
    return this.http.get<PagosMetodoTipoResponseDto[]>(`${this.apiUrl}/pagos-metodo-tipo`, {
      params: this.clean({ desde, hasta }),
    });
  }

  obtenerComprasPeriodoEstado(
    desde: string | null,
    hasta: string | null,
    agrupacion: string,
  ): Observable<ComprasPeriodoEstadoResponseDto[]> {
    return this.http.get<ComprasPeriodoEstadoResponseDto[]>(
      `${this.apiUrl}/compras-periodo-estado`,
      { params: this.clean({ desde, hasta, agrupacion }) },
    );
  }

  obtenerStockMaterialAlmacen(
    almacenId: number | null,
    categoriaId: number | null,
  ): Observable<StockMaterialAlmacenResponseDto[]> {
    return this.http.get<StockMaterialAlmacenResponseDto[]>(
      `${this.apiUrl}/stock-material-almacen`,
      { params: this.clean({ almacenId, categoriaId }) },
    );
  }

  obtenerMaterialesBajoStock(
    categoriaId: number | null,
  ): Observable<MaterialBajoStockMinimoResponseDto[]> {
    return this.http.get<MaterialBajoStockMinimoResponseDto[]>(
      `${this.apiUrl}/materiales-bajo-stock-minimo`,
      { params: this.clean({ categoriaId }) },
    );
  }

  // Angular serializa null/undefined como el string "null" en la query (HttpParams.fromObject),
  // y el backend rechazaría eso en su binding de DateTime?/int?. Este helper descarta los
  // valores vacíos para que el backend aplique sus defaults (últimos 30 días, agrupación mensual).
  private clean(params: Record<string, unknown>): Record<string, string | number> {
    const result: Record<string, string | number> = {};
    for (const [key, value] of Object.entries(params)) {
      if (value !== null && value !== undefined && value !== '') {
        result[key] = value as string | number;
      }
    }
    return result;
  }
}
