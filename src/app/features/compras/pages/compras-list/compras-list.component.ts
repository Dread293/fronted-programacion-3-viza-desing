import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { ComprasService } from '../../services/compras.service';
import { CompraResponseDto, DetalleCompraResponseDto } from '../../models/compras.models';
import { ProveedoresService } from '../../../proveedores/services/proveedores.service';
import { ProveedorResponseDto } from '../../../proveedores/models/proveedores.models';
import { InventarioService } from '../../../inventario/services/inventario.service';
import { MaterialResponseDto } from '../../../inventario/models/inventario.models';
import { ToastService } from '../../../../core/services/toast.service';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { extractApiError } from '../../../../shared/utils/http-error.util';

@Component({
  selector: 'app-compras-list',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    ReactiveFormsModule,
    SkeletonComponent,
    StatusBadgeComponent,
    ModalComponent,
    IconComponent,
  ],
  templateUrl: './compras-list.component.html',
})
export class ComprasListComponent implements OnInit {
  private readonly service = inject(ComprasService);
  private readonly proveedoresService = inject(ProveedoresService);
  private readonly inventarioService = inject(InventarioService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly compras = signal<CompraResponseDto[]>([]);
  readonly proveedores = signal<ProveedorResponseDto[]>([]);
  readonly materiales = signal<MaterialResponseDto[]>([]);

  readonly search = signal('');
  readonly filterEstado = signal('');

  // Estados canónicos que acepta el backend (CompraService.EstadosPermitidos).
  readonly estados = ['En proceso', 'Recibida', 'Cancelada'];

  readonly createModalOpen = signal(false);
  readonly saving = signal(false);
  readonly modalError = signal<string | null>(null);

  readonly detailOpen = signal(false);
  readonly detailLoading = signal(false);
  readonly detailData = signal<CompraResponseDto | null>(null);
  readonly savingEdit = signal(false);
  readonly editError = signal<string | null>(null);
  readonly editForm = this.fb.nonNullable.group({
    numero: ['', [Validators.required]],
    estado: ['En proceso', [Validators.required]],
    proveedorId: [null as number | null, [Validators.required]],
  });

  readonly detalleEditOpen = signal(false);
  readonly detalleEditing = signal<DetalleCompraResponseDto | null>(null);
  readonly detalleSaving = signal(false);
  readonly detalleError = signal<string | null>(null);
  readonly detalleForm = this.fb.nonNullable.group({
    materialId: [null as number | null, [Validators.required]],
    cantidad: [1, [Validators.required, Validators.min(1)]],
    precioUnitario: [null as number | null, [Validators.required, Validators.min(0.01)]],
  });

  // `total` es solo vista previa: el backend calcula el total oficial al guardar.
  readonly form = this.fb.nonNullable.group({
    numero: ['', [Validators.required]],
    proveedorId: [null as number | null, [Validators.required]],
    total: [0],
    detalles: this.fb.array([] as ReturnType<ComprasListComponent['createDetalleGroup']>[]),
  });

  readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const est = this.filterEstado();
    return this.compras().filter((c) => {
      if (est && c.estado !== est) return false;
      if (!q) return true;
      return (
        c.numero.toLowerCase().includes(q) ||
        c.proveedorNombre.toLowerCase().includes(q) ||
        c.estado.toLowerCase().includes(q)
      );
    });
  });

  get detalles(): FormArray {
    return this.form.controls.detalles;
  }

  private createDetalleGroup() {
    return this.fb.group({
      materialId: [null as number | null, [Validators.required]],
      cantidad: [1, [Validators.required, Validators.min(1)]],
      precioUnitario: [null as number | null, [Validators.required, Validators.min(0.01)]],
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
      compras: this.service.obtenerCompras(),
      proveedores: this.proveedoresService.obtenerProveedores().pipe(
        catchError(() => {
          this.toast.warning('No se pudieron cargar los proveedores; el selector quedará vacío.');
          return of([]);
        }),
      ),
      materiales: this.inventarioService.obtenerMateriales().pipe(
        catchError(() => {
          this.toast.warning('No se pudieron cargar los materiales; el selector quedará vacío.');
          return of([]);
        }),
      ),
    }).subscribe({
      next: ({ compras, proveedores, materiales }) => {
        this.compras.set(compras);
        this.proveedores.set(proveedores);
        this.materiales.set(materiales);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractApiError(err, 'No se pudo cargar la lista de compras.'));
        this.loading.set(false);
      },
    });
  }

  getMaterialNombre(id: number | null | undefined): string {
    if (!id) return '—';
    return this.materiales().find((m) => m.idMaterial === id)?.nombre || `Material #${id}`;
  }

  openCreate(): void {
    // Sin catálogos no se puede completar el formulario: avisar en vez de abrir un modal muerto.
    if (!this.proveedores().length) {
      this.toast.warning(
        'No hay proveedores registrados. Crea al menos uno en el módulo Proveedores y pulsa Actualizar.',
      );
      return;
    }
    if (!this.materiales().length) {
      this.toast.warning(
        'No hay materiales registrados. Regístralos en el módulo Inventario y pulsa Actualizar.',
      );
      return;
    }
    this.modalError.set(null);
    this.detalles.clear();
    this.detalles.push(this.createDetalleGroup());
    this.form.reset({
      numero: `CMP-${String(Date.now()).slice(-4)}`,
      proveedorId: this.proveedores()[0]?.proveedorId ?? null,
      total: 0,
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
    const cantidad = Number(group.get('cantidad')?.value ?? 0);
    const precio = Number(group.get('precioUnitario')?.value ?? 0);
    group.patchValue({ subtotal: Number((cantidad * precio).toFixed(2)) }, { emitEvent: false });
    this.recalculateTotal();
  }

  recalculateTotal(): void {
    const total = this.detalles.controls.reduce(
      (sum, g) => sum + Number(g.get('subtotal')?.value ?? 0),
      0,
    );
    this.form.patchValue({ total: Number(total.toFixed(2)) }, { emitEvent: false });
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.modalError.set('Revisa los campos marcados en rojo antes de guardar.');
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.modalError.set(null);

    this.service
      .crearCompra({
        numero: v.numero.trim(),
        proveedorId: Number(v.proveedorId),
        detalles: v.detalles.map((d) => ({
          materialId: Number(d.materialId),
          cantidad: Number(d.cantidad),
          precioUnitario: Number(d.precioUnitario),
        })),
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.createModalOpen.set(false);
          // Limpia el formulario automáticamente tras crear (pedido del usuario).
          this.form.reset();
          this.detalles.clear();
          this.toast.success('Compra registrada.');
          this.load();
        },
        error: (err) => {
          this.saving.set(false);
          this.modalError.set(extractApiError(err, 'No se pudo registrar la compra.'));
        },
      });
  }

  openDetail(c: CompraResponseDto): void {
    this.detailData.set(null);
    this.editError.set(null);
    this.detailLoading.set(true);
    this.detailOpen.set(true);
    this.service.obtenerCompra(c.compraId).subscribe({
      next: (data) => {
        this.detailData.set(data);
        this.editForm.reset({
          numero: data.numero,
          estado: data.estado,
          proveedorId: data.proveedorId,
        });
        this.detailLoading.set(false);
      },
      error: (err) => {
        this.detailLoading.set(false);
        this.detailOpen.set(false);
        this.toast.error(extractApiError(err, 'No se pudo consultar el detalle de la compra.'));
      },
    });
  }

  submitEdit(): void {
    const compra = this.detailData();
    if (!compra || this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      if (compra) {
        // Banner dentro del modal: el toast quedaría oculto por el top layer del <dialog>.
        this.editError.set('Completa número y proveedor, y selecciona un estado válido.');
      }
      return;
    }
    const v = this.editForm.getRawValue();
    this.savingEdit.set(true);
    this.editError.set(null);
    this.service
      .modificarCompra(compra.compraId, {
        numero: v.numero.trim(),
        estado: v.estado,
        proveedorId: Number(v.proveedorId),
      })
      .subscribe({
        next: () => {
          this.savingEdit.set(false);
          // Cierra el modal tras actualizar para liberar el top layer y mostrar el toast.
          this.detailOpen.set(false);
          this.toast.success('Compra actualizada.');
          this.load();
        },
        error: (err) => {
          this.savingEdit.set(false);
          this.editError.set(extractApiError(err, 'No se pudo actualizar la compra.'));
        },
      });
  }

  openDetalleEdit(d: DetalleCompraResponseDto): void {
    this.detalleEditing.set(d);
    this.detalleError.set(null);
    this.detalleForm.reset({
      materialId: d.materialId,
      cantidad: d.cantidad,
      precioUnitario: d.precioUnitario,
    });
    this.detalleEditOpen.set(true);
  }

  submitDetalleEdit(): void {
    const compra = this.detailData();
    const detalle = this.detalleEditing();
    if (!compra || !detalle || this.detalleForm.invalid) {
      this.detalleForm.markAllAsTouched();
      if (compra && detalle) {
        // Banner dentro del mini-modal: el toast quedaría oculto por el top layer del <dialog>.
        this.detalleError.set('Selecciona material, cantidad y precio unitario mayores que 0.');
      }
      return;
    }
    const v = this.detalleForm.getRawValue();
    this.detalleSaving.set(true);
    this.detalleError.set(null);
    this.service
      .modificarDetalle(compra.compraId, detalle.detalleCompraId, {
        materialId: Number(v.materialId),
        cantidad: Number(v.cantidad),
        precioUnitario: Number(v.precioUnitario),
      })
      .subscribe({
        next: () => {
          this.detalleSaving.set(false);
          // Cierra ambos modales (mini + detalle) para que el toast quede visible.
          this.detalleEditOpen.set(false);
          this.detailOpen.set(false);
          this.toast.success('Detalle actualizado.');
          this.load();
        },
        error: (err) => {
          this.detalleSaving.set(false);
          this.detalleError.set(extractApiError(err, 'No se pudo actualizar el detalle.'));
        },
      });
  }
}
