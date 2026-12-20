import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SignalRService } from '../../../../core/services/signalr.service';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { NotificacionesService } from '../../services/notificaciones.service';

import {
  NotificacionCreateDto,
  NotificacionResponseDto,
  NotificacionUpdateDto,
} from '../../models/notificaciones.models';

import { UsuariosService } from '../../../usuarios/services/usuarios.service';
import { UsuarioResponseDto } from '../../../usuarios/models/usuarios.models';

import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { extractApiError } from '../../../../shared/utils/http-error.util';

@Component({
  selector: 'app-notificaciones-list',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    SkeletonComponent,
    StatusBadgeComponent,
    ModalComponent,
    IconComponent,
  ],
  templateUrl: './notificaciones-list.component.html',
  styleUrl: './notificaciones-list.component.scss',
})
export class NotificacionesListComponent implements OnInit {
  private readonly signalR = inject(SignalRService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);
  private readonly service = inject(NotificacionesService);
  private readonly usuariosService = inject(UsuariosService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  readonly isAdmin = this.auth.isAdmin;

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly modalError = signal<string | null>(null);

  readonly notificaciones = signal<NotificacionResponseDto[]>([]);
  readonly usuarios = signal<UsuarioResponseDto[]>([]);

  readonly search = signal('');
  readonly filterEstado = signal('');

  readonly modalOpen = signal(false);
  readonly editingId = signal<number | null>(null);

  readonly form = this.fb.nonNullable.group({
    tipo: ['', Validators.required],
    mensaje: ['', Validators.required],
    idPedido: [null as number | null],
    idUsuario: [null as number | null, Validators.required],
  });

  readonly filtered = computed(() => {
    const query = this.search().trim().toLowerCase();
    const estado = this.filterEstado();

    return this.notificaciones().filter((n) => {
      if (estado === 'leidas' && !n.leido) return false;
      if (estado === 'pendientes' && n.leido) return false;

      if (!query) return true;

      return (
        (n.tipo ?? '').toLowerCase().includes(query) ||
        (n.mensaje ?? '').toLowerCase().includes(query) ||
        String(n.idNotificacion).includes(query) ||
        String(n.idPedido ?? '').includes(query) ||
        String(n.idUsuario ?? '').includes(query)
      );
    });
  });

  ngOnInit(): void {
    this.load();

    this.signalR.notificacionRecibida$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.load();
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    const request = this.isAdmin()
      ? this.service.obtenerTodas()
      : this.service.obtenerMisNotificaciones();

    request.subscribe({
      next: (data) => {
        this.notificaciones.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractApiError(err, 'No se pudieron cargar las notificaciones.'));
        this.loading.set(false);
      },
    });

    if (this.isAdmin()) {
      this.usuariosService.obtenerUsuarios().subscribe({
        next: (usuarios) => this.usuarios.set(usuarios),
        error: () => {
          this.toast.warning('No se pudieron cargar los usuarios destinatarios.');
        },
      });
    }
  }

  getUsuarioNombre(id: number | null): string {
    if (!id) return '—';

    const usuario = this.usuarios().find((u) => u.usuarioId === id);
    return usuario?.nombre || usuario?.correo || `Usuario #${id}`;
  }

  canMarkAsRead(notificacion: NotificacionResponseDto): boolean {
    const usuarioId = this.auth.user()?.usuarioId;

    return !notificacion.leido && usuarioId != null && notificacion.idUsuario === usuarioId;
  }

  openCreate(): void {
    this.editingId.set(null);
    this.modalError.set(null);

    this.form.reset({
      tipo: '',
      mensaje: '',
      idPedido: null,
      idUsuario: null,
    });

    this.modalOpen.set(true);
  }

  openEdit(notificacion: NotificacionResponseDto): void {
    this.editingId.set(notificacion.idNotificacion);
    this.modalError.set(null);

    this.form.reset({
      tipo: notificacion.tipo ?? '',
      mensaje: notificacion.mensaje ?? '',
      idPedido: notificacion.idPedido,
      idUsuario: notificacion.idUsuario,
    });

    this.modalOpen.set(true);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.modalError.set('Completa los campos obligatorios.');
      return;
    }

    const value = this.form.getRawValue();
    const id = this.editingId();

    this.saving.set(true);
    this.modalError.set(null);

    if (id !== null) {
      const dto: NotificacionUpdateDto = {
        tipo: value.tipo.trim(),
        mensaje: value.mensaje.trim(),
        idPedido: value.idPedido,
      };

      this.service.actualizar(id, dto).subscribe({
        next: () => {
          this.saving.set(false);
          this.modalOpen.set(false);
          this.toast.success('Notificación actualizada correctamente.');
          this.load();
        },
        error: (err) => {
          this.saving.set(false);
          this.modalError.set(extractApiError(err, 'No se pudo actualizar la notificación.'));
        },
      });

      return;
    }

    if (!value.idUsuario) {
      this.saving.set(false);
      this.modalError.set('Selecciona un usuario destinatario.');
      return;
    }

    const dto: NotificacionCreateDto = {
      tipo: value.tipo.trim(),
      mensaje: value.mensaje.trim(),
      idPedido: value.idPedido,
      idUsuario: value.idUsuario,
    };

    this.service.crear(dto).subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.toast.success('Notificación creada correctamente.');
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.modalError.set(extractApiError(err, 'No se pudo crear la notificación.'));
      },
    });
  }

  markAsRead(notificacion: NotificacionResponseDto): void {
    if (!this.canMarkAsRead(notificacion)) return;

    this.service.marcarComoLeida(notificacion.idNotificacion).subscribe({
      next: () => {
        this.toast.success('Notificación marcada como leída.');
        this.load();
      },
      error: (err) => {
        this.toast.error(extractApiError(err, 'No se pudo marcar como leída.'));
      },
    });
  }

  delete(notificacion: NotificacionResponseDto): void {
    if (!this.isAdmin()) return;

    const confirmado = window.confirm(
      `¿Estás seguro de eliminar la notificación #${notificacion.idNotificacion}?`,
    );

    if (!confirmado) return;

    this.service.eliminar(notificacion.idNotificacion).subscribe({
      next: () => {
        this.toast.success('Notificación eliminada correctamente.');
        this.load();
      },
      error: (err) => {
        this.toast.error(extractApiError(err, 'No se pudo eliminar la notificación.'));
      },
    });
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
  }
}
