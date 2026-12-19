import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { PedidosService } from '../../../pedidos/services/pedidos.service';
import { PedidoResponseDto } from '../../../pedidos/models/pedidos.models';
import { ProduccionService } from '../../../produccion/services/produccion.service';
import { OrdenTrabajoResponseDto } from '../../../produccion/models/produccion.models';
import { DisenosService } from '../../../disenos/services/disenos.service';
import { DisenoResponseDto } from '../../../disenos/models/disenos.models';
import { InventarioService } from '../../../inventario/services/inventario.service';
import { MaterialResponseDto } from '../../../inventario/models/inventario.models';
import { AuthService } from '../../../../core/services/auth.service';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [RouterLink, SkeletonComponent, StatusBadgeComponent, IconComponent],
  templateUrl: './inicio.component.html',
  styleUrl: './inicio.component.scss',
})
export class InicioComponent implements OnInit {
  private readonly pedidosService = inject(PedidosService);
  private readonly produccionService = inject(ProduccionService);
  private readonly disenosService = inject(DisenosService);
  private readonly inventarioService = inject(InventarioService);
  readonly auth = inject(AuthService);

  readonly loading = signal(true);
  readonly pedidos = signal<PedidoResponseDto[]>([]);
  readonly ordenes = signal<OrdenTrabajoResponseDto[]>([]);
  readonly disenos = signal<DisenoResponseDto[]>([]);
  readonly materiales = signal<MaterialResponseDto[]>([]);

  readonly pedidosActivos = computed(() =>
    this.pedidos().filter((p) => !['entregado', 'terminado', 'cancelado'].includes((p.estado ?? '').toLowerCase()))
  );

  readonly pedidosVencidosOProximos = computed(() =>
    this.pedidosActivos().filter((p) => p.diasRestantes !== null && p.diasRestantes !== undefined && p.diasRestantes <= 2)
  );

  readonly ordenesEnCurso = computed(() =>
    this.ordenes().filter((o) => (o.estado ?? '').toLowerCase() !== 'completada')
  );

  readonly materialesBajos = computed(() =>
    this.materiales().filter((m) => Number(m.stockActual ?? 0) <= Number(m.stockMinimo ?? 0))
  );

  readonly tablaPrioridad = computed(() =>
    [...this.pedidosActivos()]
      .sort((a, b) => (a.diasRestantes ?? 999) - (b.diasRestantes ?? 999))
      .slice(0, 6)
  );

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading.set(true);
    forkJoin({
      pedidos: this.pedidosService.obtenerPedidos().pipe(catchError(() => of([]))),
      ordenes: this.produccionService.obtenerOrdenes().pipe(catchError(() => of([]))),
      disenos: this.disenosService.obtenerDisenos().pipe(catchError(() => of([]))),
      materiales: this.inventarioService.obtenerMateriales().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ pedidos, ordenes, disenos, materiales }) => {
        this.pedidos.set(pedidos);
        this.ordenes.set(ordenes);
        this.disenos.set(disenos);
        this.materiales.set(materiales);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  venceTexto(dias: number | null): string {
    if (dias === null || dias === undefined) return 'Sin fecha';
    if (dias < 0) return 'Vencido';
    if (dias === 0) return 'Hoy';
    if (dias === 1) return 'Mañana';
    return `${dias} días`;
  }
}

