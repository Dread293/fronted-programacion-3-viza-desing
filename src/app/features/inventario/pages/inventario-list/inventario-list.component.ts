import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SignalRService } from '../../../../core/services/signalr.service';
import { InventarioService } from '../../services/inventario.service';
import {
  AlmacenResponseDto,
  CategoriaMaterialResponseDto,
  MaterialResponseDto,
  MovimientoInventarioResponseDto,
  StockAlmacenResponseDto,
} from '../../models/inventario.models';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { extractApiError } from '../../../../shared/utils/http-error.util';

@Component({
  selector: 'app-inventario-list',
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
  templateUrl: './inventario-list.component.html',
})
export class InventarioListComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly signalR = inject(SignalRService);
  private readonly service = inject(InventarioService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);

  readonly activeTab = signal<'materiales' | 'categorias' | 'almacenes' | 'movimientos'>(
    'materiales',
  );
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly materiales = signal<MaterialResponseDto[]>([]);
  readonly categorias = signal<CategoriaMaterialResponseDto[]>([]);
  readonly almacenes = signal<AlmacenResponseDto[]>([]);
  readonly movimientos = signal<MovimientoInventarioResponseDto[]>([]);
  readonly search = signal('');

  readonly canMoveStock = computed(() => this.auth.hasRole(['Administrador', 'PersonalTaller']));

  // Modals
  readonly materialModalOpen = signal(false);
  readonly editingMaterial = signal<MaterialResponseDto | null>(null);
  readonly catModalOpen = signal(false);
  readonly editingCat = signal<CategoriaMaterialResponseDto | null>(null);
  readonly almacenModalOpen = signal(false);
  readonly editingAlmacen = signal<AlmacenResponseDto | null>(null);
  readonly movModalOpen = signal(false);
  readonly movError = signal<string | null>(null);
  readonly saving = signal(false);

  // Almacen stock viewer
  readonly stockModalAlmacen = signal<AlmacenResponseDto | null>(null);
  readonly stockLoading = signal(false);
  readonly stockRows = signal<StockAlmacenResponseDto[]>([]);

  // Delete confirm
  readonly deleteKind = signal<'material' | 'categoria' | 'almacen' | null>(null);
  readonly deleteId = signal<number | null>(null);
  readonly deleteLabel = signal('');
  readonly deleting = signal(false);

  readonly filteredMateriales = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.materiales();
    return this.materiales().filter(
      (m) =>
        (m.nombre ?? '').toLowerCase().includes(q) ||
        (m.unidad ?? '').toLowerCase().includes(q) ||
        this.categoriaNombre(m.idCategoria).toLowerCase().includes(q),
    );
  });

  readonly materialForm = this.fb.nonNullable.group({
    nombre: ['', [Validators.required]],
    descripcion: [''],
    unidad: ['m²'],
    stockMinimo: [0],
    idCategoria: [0, [Validators.min(1)]],
  });

  readonly catForm = this.fb.nonNullable.group({
    nombre: ['', [Validators.required]],
    descripcion: [''],
    estado: [true],
  });

  readonly almacenForm = this.fb.nonNullable.group({
    nombre: ['', [Validators.required]],
    ubicacion: [''],
    responsable: [''],
    estado: [true],
  });

  readonly movForm = this.fb.nonNullable.group({
    tipo: ['Entrada' as 'Entrada' | 'Salida'],
    idMaterial: [0, [Validators.min(1)]],
    idAlmacen: [0, [Validators.min(1)]],
    cantidad: [1, [Validators.min(0.01)]],
    motivo: [''],
  });

  ngOnInit(): void {
    this.load();

    this.signalR.inventarioActualizado$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      console.log('Actualizando inventario desde SignalR...');

      // Actualizar materiales e historial.
      this.load();

      // Si el modal de stock está abierto, actualizarlo también.
      const almacen = this.stockModalAlmacen();

      if (almacen) {
        this.recargarStockAlmacen(almacen.idAlmacen);
      }
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      materiales: this.service.obtenerMateriales(),
      categorias: this.service.obtenerCategorias().pipe(catchError(() => of([]))),
      almacenes: this.service.obtenerAlmacenes().pipe(catchError(() => of([]))),
      movimientos: this.canMoveStock()
        ? this.service.obtenerMovimientos().pipe(catchError(() => of([])))
        : of([]),
    }).subscribe({
      next: ({ materiales, categorias, almacenes, movimientos }) => {
        this.materiales.set(materiales);
        this.categorias.set(categorias);
        this.almacenes.set(almacenes);
        this.movimientos.set(movimientos);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractApiError(err, 'No se pudo cargar el inventario.'));
        this.loading.set(false);
      },
    });
  }

  categoriaNombre(id: number): string {
    return this.categorias().find((c) => c.idCategoria === id)?.nombre ?? `Cat. #${id}`;
  }

  isLowStock(m: MaterialResponseDto): boolean {
    return Number(m.stockActual ?? 0) <= Number(m.stockMinimo ?? 0);
  }

  // Material CRUD
  openCreateMaterial(): void {
    this.editingMaterial.set(null);
    this.materialForm.reset({
      nombre: '',
      descripcion: '',
      unidad: 'm²',
      stockMinimo: 5,
      idCategoria: this.categorias().find((c) => c.estado)?.idCategoria ?? 0,
    });
    this.materialModalOpen.set(true);
  }

  openEditMaterial(m: MaterialResponseDto): void {
    this.editingMaterial.set(m);
    this.materialForm.reset({
      nombre: m.nombre ?? '',
      descripcion: m.descripcion ?? '',
      unidad: m.unidad ?? '',
      stockMinimo: Number(m.stockMinimo ?? 0),
      idCategoria: m.idCategoria,
    });
    this.materialModalOpen.set(true);
  }

  saveMaterial(): void {
    if (this.materialForm.invalid) return;
    const v = this.materialForm.getRawValue();
    const editing = this.editingMaterial();
    this.saving.set(true);
    const dto = {
      nombre: v.nombre.trim(),
      descripcion: v.descripcion.trim() || null,
      unidad: v.unidad.trim() || null,
      stockMinimo: Number(v.stockMinimo ?? 0),
      idCategoria: Number(v.idCategoria),
    };
    const req$ = editing
      ? this.service.modificarMaterial(editing.idMaterial, dto)
      : this.service.crearMaterial(dto);

    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.materialModalOpen.set(false);
        this.toast.success(editing ? 'Material actualizado.' : 'Material registrado.');
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.error(extractApiError(err, 'No se pudo guardar el material.'));
      },
    });
  }

  // Categoría CRUD
  openCreateCat(): void {
    this.editingCat.set(null);
    this.catForm.reset({ nombre: '', descripcion: '', estado: true });
    this.catModalOpen.set(true);
  }

  openEditCat(c: CategoriaMaterialResponseDto): void {
    this.editingCat.set(c);
    this.catForm.reset({ nombre: c.nombre, descripcion: c.descripcion ?? '', estado: c.estado });
    this.catModalOpen.set(true);
  }

  saveCat(): void {
    if (this.catForm.invalid) return;
    const v = this.catForm.getRawValue();
    const editing = this.editingCat();
    this.saving.set(true);
    const req$ = editing
      ? this.service.modificarCategoria(editing.idCategoria, {
          nombre: v.nombre.trim(),
          descripcion: v.descripcion.trim() || null,
          estado: v.estado,
        })
      : this.service.crearCategoria({
          nombre: v.nombre.trim(),
          descripcion: v.descripcion.trim() || null,
          estado: v.estado,
        });
    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.catModalOpen.set(false);
        this.toast.success(editing ? 'Categoría actualizada.' : 'Categoría creada.');
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.error(extractApiError(err, 'No se pudo guardar la categoría.'));
      },
    });
  }

  // Almacén CRUD + stock
  openCreateAlmacen(): void {
    this.editingAlmacen.set(null);
    this.almacenForm.reset({ nombre: '', ubicacion: '', responsable: '', estado: true });
    this.almacenModalOpen.set(true);
  }

  openEditAlmacen(a: AlmacenResponseDto): void {
    this.editingAlmacen.set(a);
    this.almacenForm.reset({
      nombre: a.nombre,
      ubicacion: a.ubicacion ?? '',
      responsable: a.responsable ?? '',
      estado: a.estado,
    });
    this.almacenModalOpen.set(true);
  }

  saveAlmacen(): void {
    if (this.almacenForm.invalid) return;
    const v = this.almacenForm.getRawValue();
    const editing = this.editingAlmacen();
    this.saving.set(true);
    const dto = {
      nombre: v.nombre.trim(),
      ubicacion: v.ubicacion.trim() || null,
      responsable: v.responsable.trim() || null,
      estado: v.estado,
    };
    const req$ = editing
      ? this.service.modificarAlmacen(editing.idAlmacen, dto)
      : this.service.crearAlmacen(dto);
    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.almacenModalOpen.set(false);
        this.toast.success(editing ? 'Almacén actualizado.' : 'Almacén creado.');
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.error(extractApiError(err, 'No se pudo guardar el almacén.'));
      },
    });
  }

  openStock(a: AlmacenResponseDto): void {
    this.stockModalAlmacen.set(a);
    this.stockRows.set([]);
    this.recargarStockAlmacen(a.idAlmacen);
  }

  // Movimiento
  openMovimiento(materialId?: number): void {
    this.movError.set(null);
    this.movForm.reset({
      tipo: 'Entrada',
      idMaterial: materialId ?? this.materiales()[0]?.idMaterial ?? 0,
      idAlmacen: this.almacenes().find((a) => a.estado)?.idAlmacen ?? 0,
      cantidad: 1,
      motivo: '',
    });
    this.movModalOpen.set(true);
  }

  saveMovimiento(): void {
    if (this.movForm.invalid) return;
    const v = this.movForm.getRawValue();
    this.saving.set(true);
    this.movError.set(null);
    this.service
      .registrarMovimiento({
        tipo: v.tipo,
        idMaterial: Number(v.idMaterial),
        idAlmacen: Number(v.idAlmacen),
        cantidad: Number(v.cantidad),
        motivo: v.motivo.trim() || null,
        idUsuarioTaller:
          this.auth.userRole() === 'PersonalTaller' ? (this.auth.user()?.usuarioId ?? null) : null,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.movModalOpen.set(false);
          this.toast.success(`Movimiento de ${v.tipo} registrado.`);
          this.load();
        },
        error: (err) => {
          this.saving.set(false);
          this.movError.set(extractApiError(err, 'No se pudo registrar el movimiento.'));
        },
      });
  }

  askDelete(kind: 'material' | 'categoria' | 'almacen', id: number, label: string): void {
    this.deleteKind.set(kind);
    this.deleteId.set(id);
    this.deleteLabel.set(label);
  }

  confirmDelete(): void {
    const kind = this.deleteKind();
    const id = this.deleteId();
    if (!kind || !id) return;
    this.deleting.set(true);

    const req$ =
      kind === 'material'
        ? this.service.eliminarMaterial(id)
        : kind === 'categoria'
          ? this.service.eliminarCategoria(id)
          : this.service.eliminarAlmacen(id);

    req$.subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteKind.set(null);
        this.toast.success('Registro eliminado.');
        this.load();
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteKind.set(null);
        this.toast.error(extractApiError(err, 'No se pudo eliminar el registro.'));
      },
    });
  }
  private recargarStockAlmacen(idAlmacen: number): void {
    this.stockLoading.set(true);

    this.service.obtenerStockAlmacen(idAlmacen).subscribe({
      next: (rows) => {
        this.stockRows.set(rows);
        this.stockLoading.set(false);
      },
      error: (err) => {
        this.stockLoading.set(false);
        this.toast.error(extractApiError(err, 'No se pudo actualizar el stock del almacén.'));
      },
    });
  }
}
