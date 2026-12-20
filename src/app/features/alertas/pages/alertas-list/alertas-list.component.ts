import { Component, OnInit, computed, inject, signal, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { AlertasService } from '../../services/alertas.service';
import { AlertaCreateDto, AlertaResponseDto, AlertaUpdateDto } from '../../models/alertas.models';

import { ToastService } from '../../../../core/services/toast.service';
import { SignalRService } from '../../../../core/services/signalr.service';

import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { extractApiError } from '../../../../shared/utils/http-error.util';

@Component({
  selector: 'app-alertas-list',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    SkeletonComponent,
    StatusBadgeComponent,
    ModalComponent,
    IconComponent,
  ],
  templateUrl: './alertas-list.component.html',
  styleUrl: './alertas-list.component.scss',
})
export class AlertasListComponent implements OnInit {
  private readonly service = inject(AlertasService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  private readonly signalR = inject(SignalRService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly alertas = signal<AlertaResponseDto[]>([]);
  readonly search = signal('');
  readonly filterEstado = signal('');
  readonly filterUrgencia = signal('');

  readonly modalOpen = signal(false);
  readonly editingId = signal<number | null>(null);

  readonly form = this.fb.nonNullable.group({
    tipo: ['', Validators.required],
    nivelUrgencia: ['', Validators.required],
    estado: ['', Validators.required],
    idPedido: [null as number | null],
  });

  readonly filtered = computed(() => {
    const query = this.search().trim().toLowerCase();
    const estado = this.filterEstado().toLowerCase();
    const urgencia = this.filterUrgencia().toLowerCase();

    return this.alertas().filter((alerta) => {
      if (estado && (alerta.estado ?? '').toLowerCase() !== estado) {
        return false;
      }

      if (urgencia && (alerta.nivelUrgencia ?? '').toLowerCase() !== urgencia) {
        return false;
      }

      if (!query) return true;

      return (
        String(alerta.idAlerta).includes(query) ||
        (alerta.tipo ?? '').toLowerCase().includes(query) ||
        (alerta.nivelUrgencia ?? '').toLowerCase().includes(query) ||
        (alerta.estado ?? '').toLowerCase().includes(query) ||
        String(alerta.idPedido ?? '').includes(query)
      );
    });
  });

  readonly estadosDisponibles = computed(() =>
    [
      ...new Set(
        this.alertas()
          .map((a) => a.estado)
          .filter((estado): estado is string => !!estado),
      ),
    ].sort(),
  );

  readonly urgenciasDisponibles = computed(() =>
    [
      ...new Set(
        this.alertas()
          .map((a) => a.nivelUrgencia)
          .filter((nivel): nivel is string => !!nivel),
      ),
    ].sort(),
  );

  ngOnInit(): void {
    this.load();

    // Actualizar alertas cuando otra sesión realice cambios.
    this.signalR.alertaRecibida$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.load();
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.service.obtenerTodas().subscribe({
      next: (data) => {
        this.alertas.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractApiError(err, 'No se pudieron cargar las alertas.'));
        this.loading.set(false);
      },
    });
  }

  openCreate(): void {
    this.editingId.set(null);
    this.form.reset({
      tipo: '',
      nivelUrgencia: '',
      estado: '',
      idPedido: null,
    });
    this.form.enable();
    this.modalOpen.set(true);
  }

  openEdit(alerta: AlertaResponseDto): void {
    this.editingId.set(alerta.idAlerta);

    this.form.reset({
      tipo: alerta.tipo ?? '',
      nivelUrgencia: alerta.nivelUrgencia ?? '',
      estado: alerta.estado ?? '',
      idPedido: alerta.idPedido,
    });

    this.form.enable();
    this.modalOpen.set(true);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    this.saving.set(true);

    const id = this.editingId();

    if (id !== null) {
      const dto: AlertaUpdateDto = {
        tipo: value.tipo.trim(),
        nivelUrgencia: value.nivelUrgencia.trim(),
        estado: value.estado.trim(),
        idPedido: value.idPedido,
      };

      this.service.actualizar(id, dto).subscribe({
        next: () => {
          this.toast.success('Alerta actualizada correctamente.');
          this.finishSave();
        },
        error: (err) => this.handleSaveError(err),
      });

      return;
    }

    const dto: AlertaCreateDto = {
      tipo: value.tipo.trim(),
      nivelUrgencia: value.nivelUrgencia.trim(),
      estado: value.estado.trim() || null,
      idPedido: value.idPedido,
    };

    this.service.crear(dto).subscribe({
      next: () => {
        this.toast.success('Alerta creada correctamente.');
        this.finishSave();
      },
      error: (err) => this.handleSaveError(err),
    });
  }

  delete(alerta: AlertaResponseDto): void {
    const confirmar = window.confirm(`¿Deseas eliminar la alerta #${alerta.idAlerta}?`);

    if (!confirmar) return;

    this.service.eliminar(alerta.idAlerta).subscribe({
      next: () => {
        this.toast.success('Alerta eliminada correctamente.');
        this.load();
      },
      error: (err) => {
        this.toast.error(extractApiError(err, 'No se pudo eliminar la alerta.'));
      },
    });
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
  }

  private finishSave(): void {
    this.saving.set(false);
    this.modalOpen.set(false);
    this.load();
  }

  private handleSaveError(err: unknown): void {
    this.saving.set(false);
    this.toast.error(extractApiError(err, 'No se pudo guardar la alerta.'));
  }
}
