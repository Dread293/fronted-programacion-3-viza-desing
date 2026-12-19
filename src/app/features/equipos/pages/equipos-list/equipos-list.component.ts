import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { EquiposService } from '../../services/equipos.service';
import { EquipoTallerResponseDto } from '../../models/equipos.models';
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
  selector: 'app-equipos-list',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    SkeletonComponent,
    StatusBadgeComponent,
    ModalComponent,
    ConfirmDialogComponent,
    IconComponent,
  ],
  templateUrl: './equipos-list.component.html',
})
export class EquiposListComponent implements OnInit {
  private readonly service = inject(EquiposService);
  private readonly usuariosService = inject(UsuariosService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly equipos = signal<EquipoTallerResponseDto[]>([]);
  readonly personalTaller = signal<UsuarioResponseDto[]>([]);
  readonly search = signal('');

  readonly modalOpen = signal(false);
  readonly editing = signal<EquipoTallerResponseDto | null>(null);
  readonly saving = signal(false);
  readonly modalError = signal<string | null>(null);

  readonly deleteTarget = signal<EquipoTallerResponseDto | null>(null);
  readonly deleting = signal(false);

  readonly form = this.fb.nonNullable.group({
    codigo: ['', [Validators.required]],
    nombre: ['', [Validators.required]],
    marca: [''],
    fechaAdquisicion: [''],
    estado: ['Operativo', [Validators.required]],
    descripcion: [''],
    idUsuarioResponsable: [null as number | null],
  });

  readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.equipos();
    return this.equipos().filter(
      (e) =>
        e.codigo.toLowerCase().includes(q) ||
        e.nombre.toLowerCase().includes(q) ||
        (e.marca ?? '').toLowerCase().includes(q) ||
        (e.nombreResponsable ?? '').toLowerCase().includes(q) ||
        e.estado.toLowerCase().includes(q)
    );
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      equipos: this.service.obtenerEquipos(),
      usuarios: this.auth.isAdmin()
        ? this.usuariosService.obtenerUsuarios().pipe(catchError(() => of([])))
        : of([]),
    }).subscribe({
      next: ({ equipos, usuarios }) => {
        this.equipos.set(equipos);
        this.personalTaller.set(usuarios.filter((u) => u.rol === 'PersonalTaller'));
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractApiError(err, 'No se pudo cargar los equipos de taller.'));
        this.loading.set(false);
      },
    });
  }

  openCreate(): void {
    this.editing.set(null);
    this.modalError.set(null);
    this.form.reset({
      codigo: '',
      nombre: '',
      marca: '',
      fechaAdquisicion: '',
      estado: 'Operativo',
      descripcion: '',
      idUsuarioResponsable: null,
    });
    this.modalOpen.set(true);
  }

  openEdit(e: EquipoTallerResponseDto): void {
    this.editing.set(e);
    this.modalError.set(null);
    this.form.reset({
      codigo: e.codigo,
      nombre: e.nombre,
      marca: e.marca ?? '',
      fechaAdquisicion: e.fechaAdquisicion ?? '',
      estado: e.estado,
      descripcion: e.descripcion ?? '',
      idUsuarioResponsable: e.idUsuarioResponsable,
    });
    this.modalOpen.set(true);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const editing = this.editing();
    this.saving.set(true);
    this.modalError.set(null);
    const dto = {
      codigo: v.codigo.trim(),
      nombre: v.nombre.trim(),
      marca: v.marca.trim() || null,
      fechaAdquisicion: v.fechaAdquisicion || null,
      estado: v.estado,
      descripcion: v.descripcion.trim() || null,
      idUsuarioResponsable: v.idUsuarioResponsable ? Number(v.idUsuarioResponsable) : null,
    };
    const req$ = editing
      ? this.service.actualizarEquipo(editing.idEquipo, dto)
      : this.service.crearEquipo(dto);

    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.toast.success(editing ? 'Equipo actualizado.' : 'Equipo registrado.');
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.modalError.set(extractApiError(err, 'No se pudo guardar el equipo.'));
      },
    });
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleting.set(true);
    this.service.eliminarEquipo(target.idEquipo).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.toast.success('Equipo dado de baja.');
        this.load();
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.toast.error(extractApiError(err, 'No se pudo eliminar el equipo.'));
      },
    });
  }
}

