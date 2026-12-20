import { Component, OnInit, computed, inject, signal, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, SlicePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';

import { AuthService } from '../../../../core/services/auth.service';
import { ComunicacionesService } from '../../services/comunicaciones.service';

import {
  EnvioComunicacionCreateDto,
  EnvioComunicacionResponseDto,
} from '../../models/envio-comunicacion.models';

import { UsuariosService } from '../../../usuarios/services/usuarios.service';
import { UsuarioResponseDto, RolResponseDto } from '../../../usuarios/models/usuarios.models';

import { ToastService } from '../../../../core/services/toast.service';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { extractApiError } from '../../../../shared/utils/http-error.util';
import { SignalRService } from '../../../../core/services/signalr.service';

@Component({
  selector: 'app-comunicaciones-list',
  standalone: true,
  imports: [
    DatePipe,
    SlicePipe,
    ReactiveFormsModule,
    SkeletonComponent,
    StatusBadgeComponent,
    ModalComponent,
    IconComponent,
  ],
  templateUrl: './comunicaciones-list.component.html',
})
export class ComunicacionesListComponent implements OnInit {
  private readonly signalR = inject(SignalRService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);
  private readonly service = inject(ComunicacionesService);
  private readonly usuariosService = inject(UsuariosService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  // Permisos
  readonly isAdmin = this.auth.isAdmin;

  readonly canEditDetail = computed(() => {
    const envio = this.detailData();
    const usuario = this.auth.user();

    if (!envio || !usuario) return false;

    return this.auth.isAdmin() || envio.idUsuarioRemitente === usuario.usuarioId;
  });

  // Estados generales
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly envios = signal<EnvioComunicacionResponseDto[]>([]);
  readonly usuarios = signal<UsuarioResponseDto[]>([]);
  readonly roles = signal<RolResponseDto[]>([]);

  readonly search = signal('');
  readonly filterTipo = signal('');

  readonly tiposAlcance = ['GENERAL', 'INDIVIDUAL', 'ROL'];

  // Modal de creación
  readonly createModalOpen = signal(false);
  readonly saving = signal(false);
  readonly modalError = signal<string | null>(null);

  // Modal de detalle
  readonly detailOpen = signal(false);
  readonly detailLoading = signal(false);
  readonly detailData = signal<EnvioComunicacionResponseDto | null>(null);

  // Edición
  readonly editing = signal(false);
  readonly savingEdit = signal(false);
  readonly editError = signal<string | null>(null);

  // Formulario de creación
  readonly form = this.fb.nonNullable.group({
    tipoAlcance: [this.auth.isAdmin() ? 'GENERAL' : 'INDIVIDUAL', Validators.required],
    idUsuarioDestinatario: [null as number | null],
    idRolDestino: [null as number | null],
    idPedido: [null as number | null],
    canal: ['INTERNO'],
    destinatario: [''],
    asunto: [''],
    mensaje: ['', Validators.required],
  });

  // Formulario de edición
  readonly editForm = this.fb.nonNullable.group({
    canal: [''],
    destinatario: [''],
    asunto: [''],
    mensaje: [''],
  });

  // Búsqueda y filtrado
  readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const tipo = this.filterTipo();

    return this.envios().filter((e) => {
      if (tipo && e.tipoAlcance !== tipo) return false;

      if (!q) return true;

      return (
        (e.asunto ?? '').toLowerCase().includes(q) ||
        (e.mensaje ?? '').toLowerCase().includes(q) ||
        (e.destinatario ?? '').toLowerCase().includes(q) ||
        (e.tipoAlcance ?? '').toLowerCase().includes(q) ||
        String(e.idEnvio).includes(q)
      );
    });
  });

  ngOnInit(): void {
    this.load();

    this.signalR.comunicacionRecibida$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.load();
    });
  }

  // Cargar comunicaciones, usuarios y roles
  load(): void {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      envios: this.service.obtenerEnvios(),

      usuarios: this.usuariosService.obtenerUsuarios().pipe(
        catchError(() => {
          this.toast.warning('No se pudieron cargar los usuarios.');
          return of([]);
        }),
      ),

      roles: this.usuariosService.obtenerRoles().pipe(
        catchError(() => {
          this.toast.warning('No se pudieron cargar los roles.');
          return of([]);
        }),
      ),
    }).subscribe({
      next: ({ envios, usuarios, roles }) => {
        this.envios.set(envios);
        this.usuarios.set(usuarios);
        this.roles.set(roles);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractApiError(err, 'No se pudieron cargar las comunicaciones.'));
        this.loading.set(false);
      },
    });
  }

  // Obtener nombre de usuario
  getUsuarioNombre(id: number | null): string {
    if (!id) return '—';

    const usuario = this.usuarios().find((u) => u.usuarioId === id);

    return usuario?.nombre || usuario?.correo || `Usuario #${id}`;
  }

  // Obtener nombre de rol
  getRolNombre(id: number | null): string {
    if (!id) return '—';

    const rol = this.roles().find((r) => r.rolId === id);

    return rol?.nombre || `Rol #${id}`;
  }

  // Obtener destinatario según alcance
  getDestinatario(envio: EnvioComunicacionResponseDto): string {
    switch (envio.tipoAlcance) {
      case 'GENERAL':
        return 'Todos los usuarios';

      case 'INDIVIDUAL':
        return this.getUsuarioNombre(envio.idUsuarioDestinatario);

      case 'ROL':
        return this.getRolNombre(envio.idRolDestino);

      default:
        return envio.destinatario || '—';
    }
  }

  // Limpiar destinatarios cuando cambia el alcance
  onTipoAlcanceChange(): void {
    const tipo = this.form.controls.tipoAlcance.value;

    if (tipo !== 'INDIVIDUAL') {
      this.form.controls.idUsuarioDestinatario.setValue(null);
    }

    if (tipo !== 'ROL') {
      this.form.controls.idRolDestino.setValue(null);
    }
  }

  // Abrir formulario de creación
  openCreate(): void {
    this.modalError.set(null);

    this.form.reset({
      tipoAlcance: this.auth.isAdmin() ? 'GENERAL' : 'INDIVIDUAL',
      idUsuarioDestinatario: null,
      idRolDestino: null,
      idPedido: null,
      canal: 'INTERNO',
      destinatario: '',
      asunto: '',
      mensaje: '',
    });

    this.createModalOpen.set(true);
  }

  // Crear comunicación
  save(): void {
    const tipo = this.form.controls.tipoAlcance.value;
    const value = this.form.getRawValue();

    if (!this.auth.isAdmin() && tipo === 'GENERAL') {
      this.modalError.set('No tienes permisos para enviar comunicaciones generales.');
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.modalError.set('El mensaje es obligatorio.');
      return;
    }

    if (tipo === 'INDIVIDUAL' && !value.idUsuarioDestinatario) {
      this.modalError.set('Selecciona el usuario destinatario.');
      return;
    }

    if (tipo === 'ROL' && !value.idRolDestino) {
      this.modalError.set('Selecciona el rol destinatario.');
      return;
    }

    const dto: EnvioComunicacionCreateDto = {
      tipoAlcance: tipo,
      idUsuarioDestinatario: tipo === 'INDIVIDUAL' ? value.idUsuarioDestinatario : null,
      idRolDestino: tipo === 'ROL' ? value.idRolDestino : null,
      idPedido: value.idPedido,
      canal: value.canal.trim() || null,
      destinatario: value.destinatario.trim() || null,
      asunto: value.asunto.trim() || null,
      mensaje: value.mensaje.trim(),
    };

    this.saving.set(true);
    this.modalError.set(null);

    this.service.crearEnvio(dto).subscribe({
      next: () => {
        this.saving.set(false);
        this.createModalOpen.set(false);
        this.toast.success('Comunicación enviada.');
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.modalError.set(extractApiError(err, 'No se pudo enviar la comunicación.'));
      },
    });
  }

  // Consultar detalle
  openDetail(envio: EnvioComunicacionResponseDto): void {
    this.detailData.set(null);
    this.editing.set(false);
    this.editError.set(null);
    this.detailLoading.set(true);
    this.detailOpen.set(true);

    this.service.obtenerEnvio(envio.idEnvio).subscribe({
      next: (data) => {
        this.detailData.set(data);

        this.editForm.reset({
          canal: data.canal ?? '',
          destinatario: data.destinatario ?? '',
          asunto: data.asunto ?? '',
          mensaje: data.mensaje ?? '',
        });

        this.detailLoading.set(false);
      },
      error: (err) => {
        this.detailLoading.set(false);
        this.detailOpen.set(false);

        this.toast.error(extractApiError(err, 'No se pudo consultar la comunicación.'));
      },
    });
  }

  // Guardar edición
  submitEdit(): void {
    const envio = this.detailData();

    if (!envio || !this.canEditDetail() || this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }

    const value = this.editForm.getRawValue();

    this.savingEdit.set(true);
    this.editError.set(null);

    this.service
      .actualizarEnvio(envio.idEnvio, {
        canal: value.canal.trim() || null,
        destinatario: value.destinatario.trim() || null,
        asunto: value.asunto.trim() || null,
        mensaje: value.mensaje.trim() || null,
      })
      .subscribe({
        next: () => {
          this.savingEdit.set(false);
          this.detailOpen.set(false);
          this.toast.success('Comunicación actualizada.');
          this.load();
        },
        error: (err) => {
          this.savingEdit.set(false);
          this.editError.set(extractApiError(err, 'No se pudo actualizar la comunicación.'));
        },
      });
  }

  // Marcar comunicación como leída
  markAsRead(envio: EnvioComunicacionResponseDto): void {
    if (envio.leido) return;

    this.service.marcarComoLeido(envio.idEnvio).subscribe({
      next: () => {
        this.toast.success('Comunicación marcada como leída.');
        this.load();
      },
      error: (err) => {
        this.toast.error(extractApiError(err, 'No se pudo marcar como leída.'));
      },
    });
  }

  // Eliminar comunicación (solo Administrador)
  deleteEnvio(envio: EnvioComunicacionResponseDto): void {
    if (!this.auth.isAdmin()) return;

    const confirmado = window.confirm(
      `¿Estás seguro de eliminar la comunicación #${envio.idEnvio}?`,
    );

    if (!confirmado) return;

    this.service.eliminarEnvio(envio.idEnvio).subscribe({
      next: () => {
        this.toast.success('Comunicación eliminada.');
        this.load();
      },
      error: (err) => {
        this.toast.error(extractApiError(err, 'No se pudo eliminar la comunicación.'));
      },
    });
  }
}
