import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { PedidosService } from '../../services/pedidos.service';
import { PedidoResponseDto } from '../../models/pedidos.models';
import { ClientesService } from '../../../clientes/services/clientes.service';
import { ClienteResponseDto } from '../../../clientes/models/clientes.models';
import { ProduccionService } from '../../../produccion/services/produccion.service';
import { TipoTrabajoResponseDto } from '../../../produccion/models/produccion.models';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { extractApiError } from '../../../../shared/utils/http-error.util';

@Component({
  selector: 'app-pedidos-list',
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
  templateUrl: './pedidos-list.component.html',
})
export class PedidosListComponent implements OnInit {
  private readonly service = inject(PedidosService);
  private readonly clientesService = inject(ClientesService);
  private readonly produccionService = inject(ProduccionService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly pedidos = signal<PedidoResponseDto[]>([]);
  readonly clientes = signal<ClienteResponseDto[]>([]);
  readonly tiposTrabajo = signal<TipoTrabajoResponseDto[]>([]);

  readonly search = signal('');
  readonly filterEstado = signal('');

  readonly createModalOpen = signal(false);
  readonly saving = signal(false);
  readonly modalError = signal<string | null>(null);

  readonly detailPedido = signal<PedidoResponseDto | null>(null);
  readonly estadoForm = this.fb.nonNullable.group({
    estadoNuevo: ['En Proceso', [Validators.required]],
    observacion: [''],
  });
  readonly changingEstado = signal(false);

  readonly deleteTarget = signal<PedidoResponseDto | null>(null);
  readonly deleting = signal(false);

  readonly estados = ['Pendiente', 'En Proceso', 'Listo para taller', 'Terminado', 'Entregado', 'Cancelado'];

  readonly form = this.fb.nonNullable.group({
    codigo: [''],
    idCliente: [null as number | null],
    fechaEntrega: [''],
    prioridad: ['Media'],
    estado: ['Pendiente'],
    total: [0],
    saldo: [0],
    detalles: this.fb.array([] as ReturnType<PedidosListComponent['createDetalleGroup']>[]),
  });

  readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const est = this.filterEstado();
    return this.pedidos().filter((p) => {
      if (est && (p.estado ?? '') !== est) return false;
      if (!q) return true;
      const clienteName = this.getClienteNombre(p.idCliente).toLowerCase();
      return (
        (p.codigo ?? '').toLowerCase().includes(q) ||
        String(p.idPedido).includes(q) ||
        clienteName.includes(q) ||
        (p.estado ?? '').toLowerCase().includes(q)
      );
    });
  });

  get detalles(): FormArray {
    return this.form.controls.detalles;
  }

  private createDetalleGroup() {
    return this.fb.group({
      descripcion: [''],
      idTipoTrabajo: [null as number | null],
      cantidad: [1],
      ancho: [null as number | null],
      alto: [null as number | null],
      unidadMedida: ['m²'],
      precioUnitario: [0],
      subtotal: [0],
    });
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      pedidos: this.service.obtenerPedidos(),
      clientes: this.auth.canSeePrices()
        ? this.clientesService.obtenerClientes().pipe(catchError(() => of([])))
        : of([]),
      tipos: this.produccionService.obtenerTiposTrabajo().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ pedidos, clientes, tipos }) => {
        this.pedidos.set(pedidos);
        this.clientes.set(clientes);
        this.tiposTrabajo.set(tipos);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractApiError(err, 'No se pudo cargar la lista de pedidos.'));
        this.loading.set(false);
      },
    });
  }

  getClienteNombre(idCliente: number | null): string {
    if (!idCliente) return '—';
    const found = this.clientes().find((c) => c.idCliente === idCliente);
    return found?.nombre || `Cliente #${idCliente}`;
  }

  getTipoTrabajoNombre(id: number | null | undefined): string {
    if (!id) return '—';
    return this.tiposTrabajo().find((t) => t.idTipoTrabajo === id)?.nombre || `Tipo #${id}`;
  }

  openCreate(): void {
    this.modalError.set(null);
    this.detalles.clear();
    this.detalles.push(this.createDetalleGroup());
    this.form.reset({
      codigo: `PED-${String(Date.now()).slice(-4)}`,
      idCliente: this.clientes()[0]?.idCliente ?? null,
      fechaEntrega: '',
      prioridad: 'Media',
      estado: 'Pendiente',
      total: 0,
      saldo: 0,
    });
    this.createModalOpen.set(true);
  }

  addDetalle(): void {
    this.detalles.push(this.createDetalleGroup());
  }

  removeDetalle(index: number): void {
    if (this.detalles.length > 1) {
      this.detalles.removeAt(index);
      this.recalculateTotal();
    }
  }

  recalculateDetalle(index: number): void {
    const group = this.detalles.at(index);
    const cantidad = Number(group.get('cantidad')?.value ?? 1);
    const ancho = Number(group.get('ancho')?.value ?? 0);
    const alto = Number(group.get('alto')?.value ?? 0);
    const precio = Number(group.get('precioUnitario')?.value ?? 0);
    const medida = ancho > 0 && alto > 0 ? ancho * alto : 1;
    const subtotal = Number((cantidad * medida * precio).toFixed(2));
    group.patchValue({ subtotal }, { emitEvent: false });
    this.recalculateTotal();
  }

  recalculateTotal(): void {
    const total = this.detalles.controls.reduce(
      (sum, g) => sum + Number(g.get('subtotal')?.value ?? 0),
      0
    );
    const rounded = Number(total.toFixed(2));
    this.form.patchValue({ total: rounded, saldo: rounded }, { emitEvent: false });
  }

  save(): void {
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.modalError.set(null);

    const detalles = v.detalles.map((d) => ({
      descripcion: d.descripcion || null,
      idTipoTrabajo: d.idTipoTrabajo ? Number(d.idTipoTrabajo) : null,
      cantidad: Number(d.cantidad ?? 1),
      ancho: d.ancho ? Number(d.ancho) : null,
      alto: d.alto ? Number(d.alto) : null,
      medidaCalculada: d.ancho && d.alto ? Number(d.ancho) * Number(d.alto) : null,
      unidadMedida: d.unidadMedida || null,
      precioUnitario: d.precioUnitario ? Number(d.precioUnitario) : null,
      subtotal: d.subtotal ? Number(d.subtotal) : null,
    }));

    this.service
      .crearPedido({
        codigo: v.codigo.trim() || null,
        idCliente: v.idCliente ? Number(v.idCliente) : null,
        fechaEntrega: v.fechaEntrega ? new Date(v.fechaEntrega).toISOString() : null,
        prioridad: v.prioridad,
        estado: v.estado,
        total: v.total,
        saldo: v.saldo,
        detalles,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.createModalOpen.set(false);
          this.toast.success('Pedido creado correctamente.');
          this.load();
        },
        error: (err) => {
          this.saving.set(false);
          this.modalError.set(extractApiError(err, 'No se pudo crear el pedido.'));
        },
      });
  }

  openDetail(p: PedidoResponseDto): void {
    this.detailPedido.set(p);
    this.estadoForm.reset({ estadoNuevo: p.estado || 'En Proceso', observacion: '' });
  }

  submitEstado(): void {
    const pedido = this.detailPedido();
    const userId = this.auth.user()?.usuarioId;
    if (!pedido || !userId || this.estadoForm.invalid) return;

    this.changingEstado.set(true);
    const { estadoNuevo, observacion } = this.estadoForm.getRawValue();
    this.service
      .cambiarEstado(pedido.idPedido, {
        estadoNuevo,
        idUsuario: userId,
        observacion: observacion.trim() || null,
      })
      .subscribe({
        next: () => {
          this.changingEstado.set(false);
          this.toast.success('Estado del pedido actualizado.');
          this.service.obtenerPedido(pedido.idPedido).subscribe({
            next: (updated) => {
              this.detailPedido.set(updated);
              this.load();
            },
          });
        },
        error: (err) => {
          this.changingEstado.set(false);
          this.toast.error(extractApiError(err, 'No se pudo cambiar el estado.'));
        },
      });
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleting.set(true);
    this.service.eliminarPedido(target.idPedido).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.toast.success('Pedido eliminado.');
        this.load();
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.toast.error(extractApiError(err, 'No se pudo eliminar el pedido.'));
      },
    });
  }
}

