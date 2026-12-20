import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { FinanzasService } from '../../services/finanzas.service';
import { PagoCreateDto, PagoUpdateDto, PagoResponseDto } from '../../models/pago.models';

import { ToastService } from '../../../../core/services/toast.service';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { extractApiError } from '../../../../shared/utils/http-error.util';

@Component({
  selector: 'app-pagos-list',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    ReactiveFormsModule,
    SkeletonComponent,
    ModalComponent,
    IconComponent,
  ],
  templateUrl: './pagos-list.component.html',
  styleUrl: './pagos-list.component.scss',
})
export class PagosListComponent implements OnInit {
  private readonly service = inject(FinanzasService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly pagos = signal<PagoResponseDto[]>([]);

  readonly search = signal('');

  readonly modalOpen = signal(false);
  readonly saving = signal(false);
  readonly modalError = signal<string | null>(null);
  readonly editingPago = signal<PagoResponseDto | null>(null);

  readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();

    if (!q) return this.pagos();

    return this.pagos().filter((p) =>
      [String(p.idPago), p.tipo ?? '', p.metodo ?? '', String(p.idPedido ?? '')].some((value) =>
        value.toLowerCase().includes(q),
      ),
    );
  });

  readonly form = this.fb.group({
    fecha: [''],
    monto: [0, [Validators.required, Validators.min(0.01)]],
    tipo: ['', [Validators.required]],
    metodo: ['', [Validators.required]],
    idPedido: [null as number | null],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.service.obtenerPagos().subscribe({
      next: (data) => {
        this.pagos.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractApiError(err, 'No se pudo cargar la lista de pagos.'));
        this.loading.set(false);
      },
    });
  }

  openCreate(): void {
    this.editingPago.set(null);
    this.modalError.set(null);

    this.form.reset({
      fecha: new Date().toISOString().slice(0, 10),
      monto: 0,
      tipo: '',
      metodo: '',
      idPedido: null,
    });

    this.modalOpen.set(true);
  }

  openEdit(pago: PagoResponseDto): void {
    this.editingPago.set(pago);
    this.modalError.set(null);

    this.form.reset({
      fecha: pago.fecha ? pago.fecha.slice(0, 10) : '',
      monto: pago.monto ?? 0,
      tipo: pago.tipo ?? '',
      metodo: pago.metodo ?? '',
      idPedido: pago.idPedido,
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

    const payload: PagoCreateDto = {
      fecha: value.fecha ? `${value.fecha}T00:00:00` : null,
      monto: Number(value.monto),
      tipo: (value.tipo ?? '').trim(),
      metodo: (value.metodo ?? '').trim(),
      idPedido: value.idPedido ? Number(value.idPedido) : null,
    };

    const pago = this.editingPago();

    this.saving.set(true);
    this.modalError.set(null);

    const request = pago
      ? this.service.actualizarPago(pago.idPago, payload as PagoUpdateDto)
      : this.service.crearPago(payload);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.toast.success(
          pago ? 'Pago actualizado correctamente.' : 'Pago registrado correctamente.',
        );
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.modalError.set(extractApiError(err, 'No se pudo guardar el pago.'));
      },
    });
  }

  delete(pago: PagoResponseDto): void {
    const confirmed = window.confirm(`¿Estás seguro de eliminar el pago #${pago.idPago}?`);

    if (!confirmed) return;

    this.service.eliminarPago(pago.idPago).subscribe({
      next: () => {
        this.toast.success('Pago eliminado correctamente.');
        this.load();
      },
      error: (err) => {
        this.toast.error(extractApiError(err, 'No se pudo eliminar el pago.'));
      },
    });
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
  }
}
