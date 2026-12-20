import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ProveedoresService } from '../../services/proveedores.service';
import {
  ProveedorMaterialResponseDto,
  ProveedorResponseDto,
} from '../../models/proveedores.models';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { extractApiError } from '../../../../shared/utils/http-error.util';

@Component({
  selector: 'app-proveedores-list',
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
  templateUrl: './proveedores-list.component.html',
  styleUrl: './proveedores-list.component.scss',
})
export class ProveedoresListComponent implements OnInit {
  private readonly service = inject(ProveedoresService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly proveedores = signal<ProveedorResponseDto[]>([]);
  readonly search = signal('');

  readonly modalOpen = signal(false);
  readonly editing = signal<ProveedorResponseDto | null>(null);
  readonly saving = signal(false);
  readonly modalError = signal<string | null>(null);

  readonly detailOpen = signal(false);
  readonly detailLoading = signal(false);
  readonly detailData = signal<ProveedorResponseDto | null>(null);

  readonly materialsOpen = signal(false);
  readonly materialsLoading = signal(false);
  readonly materialsData = signal<ProveedorMaterialResponseDto[] | null>(null);

  readonly deleteTarget = signal<ProveedorResponseDto | null>(null);
  readonly deleting = signal(false);

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required]],
    tipoInsumo: ['', [Validators.required]],
    telefono: [''],
    correo: ['', [Validators.email]],
  });

  readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.proveedores();
    return this.proveedores().filter(
      (p) =>
        p.nombre.toLowerCase().includes(q) ||
        p.tipoInsumo.toLowerCase().includes(q) ||
        (p.telefono ?? '').toLowerCase().includes(q) ||
        (p.correo ?? '').toLowerCase().includes(q),
    );
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.obtenerProveedores().subscribe({
      next: (data) => {
        this.proveedores.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractApiError(err, 'No se pudo cargar la lista de proveedores.'));
        this.loading.set(false);
      },
    });
  }

  openCreate(): void {
    this.editing.set(null);
    this.modalError.set(null);
    this.form.reset({ nombre: '', tipoInsumo: '', telefono: '', correo: '' });
    this.modalOpen.set(true);
  }

  openEdit(p: ProveedorResponseDto): void {
    this.editing.set(p);
    this.modalError.set(null);
    this.form.reset({
      nombre: p.nombre,
      tipoInsumo: p.tipoInsumo,
      telefono: p.telefono ?? '',
      correo: p.correo ?? '',
    });
    this.modalOpen.set(true);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.modalError.set('Revisa los campos marcados en rojo antes de guardar.');
      return;
    }
    const v = this.form.getRawValue();
    const dto = {
      nombre: v.nombre.trim(),
      tipoInsumo: v.tipoInsumo.trim(),
      telefono: v.telefono.trim() || null,
      correo: v.correo.trim() || null,
    };
    const editing = this.editing();
    this.saving.set(true);
    this.modalError.set(null);

    const req$ = editing
      ? this.service.modificarProveedor(editing.proveedorId, dto)
      : this.service.crearProveedor(dto);

    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.toast.success(editing ? 'Proveedor actualizado.' : 'Proveedor registrado.');
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.modalError.set(extractApiError(err, 'No se pudo guardar el proveedor.'));
      },
    });
  }

  openDetail(p: ProveedorResponseDto): void {
    this.detailData.set(null);
    this.detailLoading.set(true);
    this.detailOpen.set(true);
    this.service.obtenerProveedor(p.proveedorId).subscribe({
      next: (data) => {
        this.detailData.set(data);
        this.detailLoading.set(false);
      },
      error: (err) => {
        this.detailLoading.set(false);
        this.detailOpen.set(false);
        this.toast.error(extractApiError(err, 'No se pudo consultar la ficha del proveedor.'));
      },
    });
  }

  openMaterials(p: ProveedorResponseDto): void {
    this.materialsData.set(null);
    this.materialsLoading.set(true);
    this.materialsOpen.set(true);
    this.detailOpen.set(false);
    this.service.obtenerMaterialesProveedor(p.proveedorId).subscribe({
      next: (data) => {
        this.materialsData.set(data);
        this.materialsLoading.set(false);
      },
      error: (err) => {
        this.materialsLoading.set(false);
        this.materialsOpen.set(false);
        this.toast.error(
          extractApiError(err, 'No se pudo consultar los materiales del proveedor.'),
        );
      },
    });
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleting.set(true);
    this.service.eliminarProveedor(target.proveedorId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.toast.success('Proveedor eliminado.');
        this.load();
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.toast.error(extractApiError(err, 'No se pudo eliminar el proveedor.'));
      },
    });
  }
}
