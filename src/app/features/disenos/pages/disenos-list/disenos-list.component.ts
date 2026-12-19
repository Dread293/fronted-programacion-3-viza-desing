import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { DisenosService } from '../../services/disenos.service';
import { DisenoResponseDto } from '../../models/disenos.models';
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
  selector: 'app-disenos-list',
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
  templateUrl: './disenos-list.component.html',
  styleUrl: './disenos-list.component.scss',
})
export class DisenosListComponent implements OnInit {
  private readonly service = inject(DisenosService);
  private readonly pedidosService = inject(PedidosService);
  private readonly usuariosService = inject(UsuariosService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly disenos = signal<DisenoResponseDto[]>([]);
  readonly pedidos = signal<PedidoResponseDto[]>([]);
  readonly disenadores = signal<UsuarioResponseDto[]>([]);
  readonly search = signal('');

  readonly canManage = computed(() => this.auth.hasRole(['Administrador', 'Disenador']));
  readonly isDesignerView = computed(() => this.auth.userRole() === 'Disenador');

  readonly modalOpen = signal(false);
  readonly editing = signal<DisenoResponseDto | null>(null);
  readonly saving = signal(false);

  readonly uploadTarget = signal<DisenoResponseDto | null>(null);
  readonly selectedFile = signal<File | null>(null);
  readonly uploading = signal(false);

  readonly viewFilesTarget = signal<DisenoResponseDto | null>(null);
  readonly deleteTarget = signal<DisenoResponseDto | null>(null);
  readonly deleting = signal(false);

  readonly form = this.fb.nonNullable.group({
    idPedido: [null as number | null],
    idUsuarioDisenador: [null as number | null],
    version: [1, [Validators.min(1)]],
    estado: ['Por diseñar'],
    observaciones: [''],
  });

  readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.disenos();
    return this.disenos().filter(
      (d) =>
        (d.estado ?? '').toLowerCase().includes(q) ||
        (d.nombreDisenador ?? '').toLowerCase().includes(q) ||
        (d.observaciones ?? '').toLowerCase().includes(q) ||
        String(d.idPedido ?? '').includes(q)
    );
  });

  readonly kanbanGroups = computed(() => {
    const list = this.filtered();
    return [
      {
        title: 'Por diseñar',
        items: list.filter((d) => ['pendiente', 'por diseñar', 'por disenar'].includes((d.estado ?? '').toLowerCase())),
      },
      {
        title: 'En revisión',
        items: list.filter((d) => ['en revisión', 'en revision', 'proceso', 'en proceso'].includes((d.estado ?? '').toLowerCase())),
      },
      {
        title: 'Listo para taller',
        items: list.filter((d) => ['listo para taller', 'aprobado', 'completado'].includes((d.estado ?? '').toLowerCase())),
      },
    ];
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      disenos: this.service.obtenerDisenos(),
      pedidos: this.pedidosService.obtenerPedidos().pipe(catchError(() => of([]))),
      usuarios: this.auth.isAdmin()
        ? this.usuariosService.obtenerUsuarios().pipe(catchError(() => of([])))
        : of([]),
    }).subscribe({
      next: ({ disenos, pedidos, usuarios }) => {
        this.disenos.set(disenos);
        this.pedidos.set(pedidos);
        this.disenadores.set(usuarios.filter((u) => u.rol === 'Disenador'));
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractApiError(err, 'No se pudo cargar la lista de diseños.'));
        this.loading.set(false);
      },
    });
  }

  pedidoLabel(idPedido: number | null): string {
    if (!idPedido) return 'Sin pedido';
    const p = this.pedidos().find((x) => x.idPedido === idPedido);
    return p?.codigo || `#${idPedido}`;
  }

  openCreate(): void {
    this.editing.set(null);
    this.form.reset({
      idPedido: this.pedidos()[0]?.idPedido ?? null,
      idUsuarioDisenador: this.isDesignerView()
        ? (this.auth.user()?.usuarioId ?? null)
        : (this.disenadores()[0]?.usuarioId ?? null),
      version: 1,
      estado: 'Por diseñar',
      observaciones: '',
    });
    this.modalOpen.set(true);
  }

  openEdit(d: DisenoResponseDto): void {
    this.editing.set(d);
    this.form.reset({
      idPedido: d.idPedido,
      idUsuarioDisenador: d.idUsuarioDisenador,
      version: d.version ?? 1,
      estado: d.estado ?? 'Por diseñar',
      observaciones: d.observaciones ?? '',
    });
    this.modalOpen.set(true);
  }

  save(): void {
    const v = this.form.getRawValue();
    const editing = this.editing();
    this.saving.set(true);
    const dto = {
      idPedido: v.idPedido ? Number(v.idPedido) : null,
      idUsuarioDisenador: v.idUsuarioDisenador ? Number(v.idUsuarioDisenador) : null,
      version: Number(v.version || 1),
      estado: v.estado,
      observaciones: v.observaciones.trim() || null,
      fechaInicio: editing?.fechaInicio ?? new Date().toISOString(),
    };
    const req$ = editing
      ? this.service.actualizarDiseno(editing.idDiseno, dto)
      : this.service.crearDiseno(dto);

    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.toast.success(editing ? 'Diseño actualizado.' : 'Diseño registrado.');
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.error(extractApiError(err, 'No se pudo guardar el diseño.'));
      },
    });
  }

  openUpload(d: DisenoResponseDto): void {
    this.selectedFile.set(null);
    this.uploadTarget.set(d);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile.set(input.files?.[0] ?? null);
  }

  uploadFile(): void {
    const target = this.uploadTarget();
    const file = this.selectedFile();
    if (!target || !file) return;
    this.uploading.set(true);
    this.service.adjuntarArchivo(target.idDiseno, file, target.version ?? 1).subscribe({
      next: () => {
        this.uploading.set(false);
        this.uploadTarget.set(null);
        this.selectedFile.set(null);
        this.toast.success('Archivo adjuntado correctamente.');
        this.load();
      },
      error: (err) => {
        this.uploading.set(false);
        this.toast.error(extractApiError(err, 'No se pudo subir el archivo.'));
      },
    });
  }

  fileUrl(ruta: string | null): string {
    return this.service.fileUrl(ruta);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleting.set(true);
    this.service.eliminarDiseno(target.idDiseno).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.toast.success('Diseño eliminado.');
        this.load();
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.toast.error(extractApiError(err, 'No se pudo eliminar el diseño.'));
      },
    });
  }
}

