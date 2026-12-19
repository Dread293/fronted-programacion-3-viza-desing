import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { ProduccionService } from '../../services/produccion.service';
import { OrdenTrabajoResponseDto, TipoTrabajoResponseDto } from '../../models/produccion.models';
import { PedidosService } from '../../../pedidos/services/pedidos.service';
import { PedidoResponseDto } from '../../../pedidos/models/pedidos.models';
import { UsuariosService } from '../../../usuarios/services/usuarios.service';
import { UsuarioResponseDto } from '../../../usuarios/models/usuarios.models';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { extractApiError } from '../../../../shared/utils/http-error.util';

@Component({
  selector: 'app-produccion-list',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    ReactiveFormsModule,
    SkeletonComponent,
    StatusBadgeComponent,
    ModalComponent,
    ConfirmDialogComponent,
    IconComponent,
  ],
  templateUrl: './produccion-list.component.html',
  styleUrl: './produccion-list.component.scss',
})
export class ProduccionListComponent implements OnInit {
  private readonly service = inject(ProduccionService);
  private readonly pedidosService = inject(PedidosService);
  private readonly usuariosService = inject(UsuariosService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);

  readonly activeTab = signal<'ordenes' | 'tipos'>('ordenes');
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly ordenes = signal<OrdenTrabajoResponseDto[]>([]);
  readonly tipos = signal<TipoTrabajoResponseDto[]>([]);
  readonly pedidos = signal<PedidoResponseDto[]>([]);
  readonly personalTaller = signal<UsuarioResponseDto[]>([]);
  readonly search = signal('');

  readonly isTallerView = computed(() => this.auth.userRole() === 'PersonalTaller');
  readonly canCreateOrden = computed(() => this.auth.hasRole(['Administrador', 'Secretaria']));
  readonly canUpdateAvance = computed(() => this.auth.hasRole(['Administrador', 'PersonalTaller']));

  // Workload summary (Figma 224:3311)
  readonly workloadStats = computed(() => {
    const map = new Map<string, { nombre: string; activas: number; promedioAvance: number; suma: number }>();
    for (const o of this.ordenes()) {
      const key = o.nombreEjecutor || (o.idUsuarioEjecuta ? `Operario #${o.idUsuarioEjecuta}` : 'Sin asignar');
      const entry = map.get(key) ?? { nombre: key, activas: 0, promedioAvance: 0, suma: 0 };
      if ((o.estado ?? '').toLowerCase() !== 'completada') {
        entry.activas++;
      }
      entry.suma += Number(o.avancePct ?? 0);
      map.set(key, entry);
    }
    return Array.from(map.values()).map((e) => ({
      ...e,
      pct: Math.min(100, Math.round(e.activas * 25)),
    }));
  });

  readonly filteredOrdenes = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.ordenes();
    return this.ordenes().filter(
      (o) =>
        (o.tipoTarea ?? '').toLowerCase().includes(q) ||
        (o.nombreEjecutor ?? '').toLowerCase().includes(q) ||
        (o.estado ?? '').toLowerCase().includes(q) ||
        String(o.idPedido ?? '').includes(q)
    );
  });

  // Modals
  readonly ordenModalOpen = signal(false);
  readonly savingOrden = signal(false);

  readonly avanceTarget = signal<OrdenTrabajoResponseDto | null>(null);
  readonly avanceForm = this.fb.nonNullable.group({
    avancePct: [0, [Validators.min(0), Validators.max(100)]],
    estado: ['En Proceso'],
  });
  readonly savingAvance = signal(false);

  readonly tipoModalOpen = signal(false);
  readonly editingTipo = signal<TipoTrabajoResponseDto | null>(null);
  readonly savingTipo = signal(false);

  readonly deleteOrdenTarget = signal<OrdenTrabajoResponseDto | null>(null);
  readonly deleteTipoTarget = signal<TipoTrabajoResponseDto | null>(null);
  readonly deleting = signal(false);

  readonly ordenForm = this.fb.nonNullable.group({
    idPedido: [null as number | null],
    tipoTarea: ['', [Validators.required]],
    idUsuarioEjecuta: [null as number | null],
    fechaFin: [''],
    estado: ['Pendiente'],
  });

  readonly tipoForm = this.fb.nonNullable.group({
    nombre: ['', [Validators.required]],
    unidadMedida: ['m²'],
    precioBase: [null as number | null],
    estado: ['Activo'],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      ordenes: this.service.obtenerOrdenes(),
      tipos: this.service.obtenerTiposTrabajo().pipe(catchError(() => of([]))),
      pedidos: this.pedidosService.obtenerPedidos().pipe(catchError(() => of([]))),
      usuarios: this.auth.isAdmin()
        ? this.usuariosService.obtenerUsuarios().pipe(catchError(() => of([])))
        : of([]),
    }).subscribe({
      next: ({ ordenes, tipos, pedidos, usuarios }) => {
        this.ordenes.set(ordenes);
        this.tipos.set(tipos);
        this.pedidos.set(pedidos);
        this.personalTaller.set(usuarios.filter((u) => u.rol === 'PersonalTaller'));
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractApiError(err, 'No se pudo cargar producción.'));
        this.loading.set(false);
      },
    });
  }

  pedidoLabel(idPedido: number | null): string {
    if (!idPedido) return 'Sin pedido';
    const p = this.pedidos().find((x) => x.idPedido === idPedido);
    return p?.codigo || `#${idPedido}`;
  }

  openCreateOrden(): void {
    this.ordenForm.reset({
      idPedido: this.pedidos()[0]?.idPedido ?? null,
      tipoTarea: '',
      idUsuarioEjecuta: this.personalTaller()[0]?.usuarioId ?? null,
      fechaFin: '',
      estado: 'Pendiente',
    });
    this.ordenModalOpen.set(true);
  }

  saveOrden(): void {
    if (this.ordenForm.invalid) {
      this.ordenForm.markAllAsTouched();
      return;
    }
    const v = this.ordenForm.getRawValue();
    this.savingOrden.set(true);
    this.service
      .crearOrden({
        idPedido: v.idPedido ? Number(v.idPedido) : null,
        tipoTarea: v.tipoTarea.trim(),
        idUsuarioEjecuta: v.idUsuarioEjecuta ? Number(v.idUsuarioEjecuta) : null,
        idUsuarioAsigna: this.auth.isAdmin() ? (this.auth.user()?.usuarioId ?? null) : null,
        fechaAsignacion: new Date().toISOString(),
        fechaFin: v.fechaFin ? new Date(v.fechaFin).toISOString() : null,
        estado: v.estado,
        avancePct: 0,
      })
      .subscribe({
        next: () => {
          this.savingOrden.set(false);
          this.ordenModalOpen.set(false);
          this.toast.success('Orden de trabajo asignada.');
          this.load();
        },
        error: (err) => {
          this.savingOrden.set(false);
          this.toast.error(extractApiError(err, 'No se pudo crear la orden.'));
        },
      });
  }

  quickSetAvance(o: OrdenTrabajoResponseDto, avancePct: number, estado: string): void {
    this.service
      .actualizarAvance(o.idTarea, {
        avancePct,
        estado,
        fechaFin: avancePct >= 100 ? new Date().toISOString() : null,
      })
      .subscribe({
        next: () => {
          this.toast.success(`Orden #${o.idTarea}: ${estado} (${avancePct}%)`);
          this.load();
        },
        error: (err) => this.toast.error(extractApiError(err, 'No se pudo actualizar el avance.')),
      });
  }

  openAvanceModal(o: OrdenTrabajoResponseDto): void {
    this.avanceTarget.set(o);
    this.avanceForm.reset({
      avancePct: Number(o.avancePct ?? 0),
      estado: o.estado ?? 'En Proceso',
    });
  }

  saveAvance(): void {
    const target = this.avanceTarget();
    if (!target) return;
    const v = this.avanceForm.getRawValue();
    this.savingAvance.set(true);
    this.service
      .actualizarAvance(target.idTarea, {
        avancePct: Number(v.avancePct),
        estado: v.estado,
        fechaFin: Number(v.avancePct) >= 100 ? new Date().toISOString() : null,
      })
      .subscribe({
        next: () => {
          this.savingAvance.set(false);
          this.avanceTarget.set(null);
          this.toast.success('Avance actualizado.');
          this.load();
        },
        error: (err) => {
          this.savingAvance.set(false);
          this.toast.error(extractApiError(err, 'No se pudo actualizar el avance.'));
        },
      });
  }

  openCreateTipo(): void {
    this.editingTipo.set(null);
    this.tipoForm.reset({ nombre: '', unidadMedida: 'm²', precioBase: null, estado: 'Activo' });
    this.tipoModalOpen.set(true);
  }

  openEditTipo(t: TipoTrabajoResponseDto): void {
    this.editingTipo.set(t);
    this.tipoForm.reset({
      nombre: t.nombre ?? '',
      unidadMedida: t.unidadMedida ?? '',
      precioBase: t.precioBase ?? null,
      estado: t.estado ?? 'Activo',
    });
    this.tipoModalOpen.set(true);
  }

  saveTipo(): void {
    if (this.tipoForm.invalid) return;
    const v = this.tipoForm.getRawValue();
    const editing = this.editingTipo();
    this.savingTipo.set(true);
    const dto = {
      nombre: v.nombre.trim(),
      unidadMedida: v.unidadMedida.trim() || null,
      precioBase: v.precioBase,
      estado: v.estado,
    };
    const req$ = editing
      ? this.service.actualizarTipoTrabajo(editing.idTipoTrabajo, dto)
      : this.service.crearTipoTrabajo(dto);

    req$.subscribe({
      next: () => {
        this.savingTipo.set(false);
        this.tipoModalOpen.set(false);
        this.toast.success(editing ? 'Tipo actualizado.' : 'Tipo de trabajo creado.');
        this.load();
      },
      error: (err) => {
        this.savingTipo.set(false);
        this.toast.error(extractApiError(err, 'No se pudo guardar el tipo de trabajo.'));
      },
    });
  }

  confirmDeleteOrden(): void {
    const target = this.deleteOrdenTarget();
    if (!target) return;
    this.deleting.set(true);
    this.service.eliminarOrden(target.idTarea).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteOrdenTarget.set(null);
        this.toast.success('Orden eliminada.');
        this.load();
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteOrdenTarget.set(null);
        this.toast.error(extractApiError(err, 'No se pudo eliminar la orden.'));
      },
    });
  }

  confirmDeleteTipo(): void {
    const target = this.deleteTipoTarget();
    if (!target) return;
    this.deleting.set(true);
    this.service.eliminarTipoTrabajo(target.idTipoTrabajo).subscribe({
      next: (res) => {
        this.deleting.set(false);
        this.deleteTipoTarget.set(null);
        this.toast.success(res.mensaje || 'Tipo desactivado.');
        this.load();
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteTipoTarget.set(null);
        this.toast.error(extractApiError(err, 'No se pudo eliminar el tipo.'));
      },
    });
  }
}

