import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { catchError, forkJoin, of } from 'rxjs';
import { ReportesService } from '../../services/reportes.service';
import {
  ComprasPeriodoEstadoResponseDto,
  IngresosPeriodoResponseDto,
  MaterialBajoStockMinimoResponseDto,
  PagosMetodoTipoResponseDto,
  PedidoProximoVencerResponseDto,
  StockMaterialAlmacenResponseDto,
  VentasPeriodoResponseDto,
} from '../../models/reportes.models';
import { InventarioService } from '../../../inventario/services/inventario.service';
import {
  AlmacenResponseDto,
  CategoriaMaterialResponseDto,
} from '../../../inventario/models/inventario.models';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { extractApiError } from '../../../../shared/utils/http-error.util';

type ReportTab = 'proximos' | 'ventas' | 'ingresos' | 'pagos' | 'compras' | 'stock' | 'bajostock';

@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [DatePipe, DecimalPipe, SkeletonComponent, StatusBadgeComponent],
  templateUrl: './reportes.component.html',
})
export class ReportesComponent implements OnInit {
  private readonly service = inject(ReportesService);
  private readonly inventarioService = inject(InventarioService);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);

  readonly activeTab = signal<ReportTab>('proximos');

  // Catálogos para los filtros de stock (solo lectura del módulo Inventario).
  readonly almacenes = signal<AlmacenResponseDto[]>([]);
  readonly categorias = signal<CategoriaMaterialResponseDto[]>([]);

  // Filtros por pestaña.
  readonly proximosDias = signal('7');
  readonly ventasDesde = signal('');
  readonly ventasHasta = signal('');
  readonly ventasAgrupacion = signal('mes');
  readonly ingresosDesde = signal('');
  readonly ingresosHasta = signal('');
  readonly ingresosAgrupacion = signal('mes');
  readonly pagosDesde = signal('');
  readonly pagosHasta = signal('');
  readonly comprasDesde = signal('');
  readonly comprasHasta = signal('');
  readonly comprasAgrupacion = signal('mes');
  readonly stockAlmacenId = signal<number | null>(null);
  readonly stockCategoriaId = signal<number | null>(null);
  readonly bajoCategoriaId = signal<number | null>(null);

  // Estado por informe: data null = aún no se generó.
  readonly proximosData = signal<PedidoProximoVencerResponseDto[] | null>(null);
  readonly proximosLoading = signal(false);
  readonly proximosError = signal<string | null>(null);

  readonly ventasData = signal<VentasPeriodoResponseDto[] | null>(null);
  readonly ventasLoading = signal(false);
  readonly ventasError = signal<string | null>(null);

  readonly ingresosData = signal<IngresosPeriodoResponseDto[] | null>(null);
  readonly ingresosLoading = signal(false);
  readonly ingresosError = signal<string | null>(null);

  readonly pagosData = signal<PagosMetodoTipoResponseDto[] | null>(null);
  readonly pagosLoading = signal(false);
  readonly pagosError = signal<string | null>(null);

  readonly comprasData = signal<ComprasPeriodoEstadoResponseDto[] | null>(null);
  readonly comprasLoading = signal(false);
  readonly comprasError = signal<string | null>(null);

  readonly stockData = signal<StockMaterialAlmacenResponseDto[] | null>(null);
  readonly stockLoading = signal(false);
  readonly stockError = signal<string | null>(null);

  readonly bajoData = signal<MaterialBajoStockMinimoResponseDto[] | null>(null);
  readonly bajoLoading = signal(false);
  readonly bajoError = signal<string | null>(null);

  // Totales para los pies de tabla.
  readonly totalVentasFacturado = computed(() =>
    (this.ventasData() ?? []).reduce((sum, r) => sum + r.totalFacturado, 0),
  );
  readonly totalVentasSaldo = computed(() =>
    (this.ventasData() ?? []).reduce((sum, r) => sum + r.saldoPendiente, 0),
  );
  readonly totalIngresosPeriodo = computed(() =>
    (this.ingresosData() ?? []).reduce((sum, r) => sum + r.totalIngresos, 0),
  );
  readonly totalPagosMetodo = computed(() =>
    (this.pagosData() ?? []).reduce((sum, r) => sum + r.total, 0),
  );
  readonly totalComprasEstado = computed(() =>
    (this.comprasData() ?? []).reduce((sum, r) => sum + r.total, 0),
  );

  ngOnInit(): void {
    forkJoin({
      almacenes: this.inventarioService.obtenerAlmacenes().pipe(
        catchError(() => {
          this.toast.warning('No se pudieron cargar los almacenes para los filtros.');
          return of([]);
        }),
      ),
      categorias: this.inventarioService.obtenerCategorias().pipe(
        catchError(() => {
          this.toast.warning('No se pudieron cargar las categorías para los filtros.');
          return of([]);
        }),
      ),
    }).subscribe(({ almacenes, categorias }) => {
      this.almacenes.set(almacenes);
      this.categorias.set(categorias);
    });
  }

  // Convierte el valor de un <select> a id numérico o null ("Todas"/"Todos").
  toIdOrNull(value: string): number | null {
    return value === '' ? null : Number(value);
  }

  generarProximos(): void {
    const raw = this.proximosDias().trim();
    const dias = raw === '' || Number.isNaN(Number(raw)) ? null : Number(raw);
    this.proximosLoading.set(true);
    this.proximosError.set(null);
    this.service.obtenerPedidosProximosVencer(dias).subscribe({
      next: (data) => {
        this.proximosData.set(data);
        this.proximosLoading.set(false);
      },
      error: (err) => {
        this.proximosData.set(null);
        this.proximosError.set(extractApiError(err, 'No se pudo generar el reporte.'));
        this.proximosLoading.set(false);
      },
    });
  }

  generarVentas(): void {
    this.ventasLoading.set(true);
    this.ventasError.set(null);
    this.service
      .obtenerVentasPeriodo(
        this.ventasDesde().trim() || null,
        this.ventasHasta().trim() || null,
        this.ventasAgrupacion(),
      )
      .subscribe({
        next: (data) => {
          this.ventasData.set(data);
          this.ventasLoading.set(false);
        },
        error: (err) => {
          this.ventasData.set(null);
          this.ventasError.set(extractApiError(err, 'No se pudo generar el reporte.'));
          this.ventasLoading.set(false);
        },
      });
  }

  generarIngresos(): void {
    this.ingresosLoading.set(true);
    this.ingresosError.set(null);
    this.service
      .obtenerIngresosPeriodo(
        this.ingresosDesde().trim() || null,
        this.ingresosHasta().trim() || null,
        this.ingresosAgrupacion(),
      )
      .subscribe({
        next: (data) => {
          this.ingresosData.set(data);
          this.ingresosLoading.set(false);
        },
        error: (err) => {
          this.ingresosData.set(null);
          this.ingresosError.set(extractApiError(err, 'No se pudo generar el reporte.'));
          this.ingresosLoading.set(false);
        },
      });
  }

  generarPagos(): void {
    this.pagosLoading.set(true);
    this.pagosError.set(null);
    this.service
      .obtenerPagosMetodoTipo(this.pagosDesde().trim() || null, this.pagosHasta().trim() || null)
      .subscribe({
        next: (data) => {
          this.pagosData.set(data);
          this.pagosLoading.set(false);
        },
        error: (err) => {
          this.pagosData.set(null);
          this.pagosError.set(extractApiError(err, 'No se pudo generar el reporte.'));
          this.pagosLoading.set(false);
        },
      });
  }

  generarCompras(): void {
    this.comprasLoading.set(true);
    this.comprasError.set(null);
    this.service
      .obtenerComprasPeriodoEstado(
        this.comprasDesde().trim() || null,
        this.comprasHasta().trim() || null,
        this.comprasAgrupacion(),
      )
      .subscribe({
        next: (data) => {
          this.comprasData.set(data);
          this.comprasLoading.set(false);
        },
        error: (err) => {
          this.comprasData.set(null);
          this.comprasError.set(extractApiError(err, 'No se pudo generar el reporte.'));
          this.comprasLoading.set(false);
        },
      });
  }

  generarStock(): void {
    this.stockLoading.set(true);
    this.stockError.set(null);
    this.service
      .obtenerStockMaterialAlmacen(this.stockAlmacenId(), this.stockCategoriaId())
      .subscribe({
        next: (data) => {
          this.stockData.set(data);
          this.stockLoading.set(false);
        },
        error: (err) => {
          this.stockData.set(null);
          this.stockError.set(extractApiError(err, 'No se pudo generar el reporte.'));
          this.stockLoading.set(false);
        },
      });
  }

  generarBajoStock(): void {
    this.bajoLoading.set(true);
    this.bajoError.set(null);
    this.service.obtenerMaterialesBajoStock(this.bajoCategoriaId()).subscribe({
      next: (data) => {
        this.bajoData.set(data);
        this.bajoLoading.set(false);
      },
      error: (err) => {
        this.bajoData.set(null);
        this.bajoError.set(extractApiError(err, 'No se pudo generar el reporte.'));
        this.bajoLoading.set(false);
      },
    });
  }
}
