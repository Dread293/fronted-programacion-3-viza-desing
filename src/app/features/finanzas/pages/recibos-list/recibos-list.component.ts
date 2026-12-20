import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { FinanzasService } from '../../services/finanzas.service';

import { ReciboCreateDto, ReciboUpdateDto, ReciboResponseDto } from '../../models/recibo.models';

import { PagoResponseDto } from '../../models/pago.models';

import { ToastService } from '../../../../core/services/toast.service';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { extractApiError } from '../../../../shared/utils/http-error.util';

@Component({
  selector: 'app-recibos-list',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, SkeletonComponent, ModalComponent, IconComponent],
  templateUrl: './recibos-list.component.html',
  styleUrl: './recibos-list.component.scss',
})
export class RecibosListComponent implements OnInit {
  private readonly service = inject(FinanzasService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly recibos = signal<ReciboResponseDto[]>([]);
  readonly pagos = signal<PagoResponseDto[]>([]);
  readonly pagosError = signal<string | null>(null);

  readonly search = signal('');

  readonly modalOpen = signal(false);
  readonly saving = signal(false);
  readonly modalError = signal<string | null>(null);
  readonly editingRecibo = signal<ReciboResponseDto | null>(null);

  readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();

    if (!q) return this.recibos();

    return this.recibos().filter((r) =>
      [String(r.idRecibo), r.numero ?? '', String(r.idPago ?? '')].some((value) =>
        value.toLowerCase().includes(q),
      ),
    );
  });

  readonly form = this.fb.group({
    numero: ['', [Validators.required]],
    fechaEmision: [''],
    archivoPdf: [''],
    idPago: [null as number | null, [Validators.required, Validators.min(1)]],
  });

  ngOnInit(): void {
    this.load();
    this.loadPagos();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.service.obtenerRecibos().subscribe({
      next: (data) => {
        this.recibos.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractApiError(err, 'No se pudo cargar la lista de recibos.'));
        this.loading.set(false);
      },
    });
  }

  loadPagos(): void {
    this.pagosError.set(null);

    this.service.obtenerPagos().subscribe({
      next: (data) => {
        this.pagos.set(data);
      },
      error: (err) => {
        this.pagosError.set(extractApiError(err, 'No se pudieron cargar los pagos.'));
      },
    });
  }

  openCreate(): void {
    this.editingRecibo.set(null);
    this.modalError.set(null);

    this.form.reset({
      numero: '',
      fechaEmision: new Date().toISOString().slice(0, 10),
      archivoPdf: '',
      idPago: null,
    });

    this.modalOpen.set(true);
  }

  openEdit(recibo: ReciboResponseDto): void {
    this.editingRecibo.set(recibo);
    this.modalError.set(null);

    this.form.reset({
      numero: recibo.numero ?? '',
      fechaEmision: recibo.fechaEmision ? recibo.fechaEmision.slice(0, 10) : '',
      archivoPdf: recibo.archivoPdf ?? '',
      idPago: recibo.idPago,
    });

    this.modalOpen.set(true);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.modalError.set('Revisa los campos marcados antes de guardar.');
      return;
    }

    const value = this.form.getRawValue();

    const payload: ReciboCreateDto = {
      numero: value.numero!.trim(),
      fechaEmision: value.fechaEmision ? `${value.fechaEmision}T00:00:00` : null,
      archivoPdf: value.archivoPdf?.trim() || null,
      idPago: Number(value.idPago),
    };

    const recibo = this.editingRecibo();

    this.saving.set(true);
    this.modalError.set(null);

    const request = recibo
      ? this.service.actualizarRecibo(recibo.idRecibo, payload as ReciboUpdateDto)
      : this.service.crearRecibo(payload);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);

        this.toast.success(
          recibo ? 'Recibo actualizado correctamente.' : 'Recibo registrado correctamente.',
        );

        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.modalError.set(extractApiError(err, 'No se pudo guardar el recibo.'));
      },
    });
  }

  delete(recibo: ReciboResponseDto): void {
    const confirmed = window.confirm(`¿Estás seguro de eliminar el recibo ${recibo.numero}?`);

    if (!confirmed) return;

    this.service.eliminarRecibo(recibo.idRecibo).subscribe({
      next: () => {
        this.toast.success('Recibo eliminado correctamente.');
        this.load();
      },
      error: (err) => {
        this.toast.error(extractApiError(err, 'No se pudo eliminar el recibo.'));
      },
    });
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
  }

  nombrePago(idPago: number | null): string {
    if (idPago === null) return '—';

    const pago = this.pagos().find((p) => p.idPago === idPago);

    return pago
      ? `Pago #${pago.idPago} · Bs ${Number(pago.monto ?? 0).toFixed(2)}`
      : `Pago #${idPago}`;
  }
}
