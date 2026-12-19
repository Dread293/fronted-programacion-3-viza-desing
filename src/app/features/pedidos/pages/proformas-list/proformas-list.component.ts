import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { PedidosService } from '../../services/pedidos.service';
import { PedidoResponseDto, ProformaResponseDto } from '../../models/pedidos.models';
import { ClientesService } from '../../../clientes/services/clientes.service';
import { ClienteResponseDto } from '../../../clientes/models/clientes.models';
import { ToastService } from '../../../../core/services/toast.service';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { extractApiError } from '../../../../shared/utils/http-error.util';

@Component({
  selector: 'app-proformas-list',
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
  templateUrl: './proformas-list.component.html',
})
export class ProformasListComponent implements OnInit {
  private readonly service = inject(PedidosService);
  private readonly clientesService = inject(ClientesService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly proformas = signal<ProformaResponseDto[]>([]);
  readonly pedidos = signal<PedidoResponseDto[]>([]);
  readonly clientes = signal<ClienteResponseDto[]>([]);
  readonly search = signal('');

  readonly modalOpen = signal(false);
  readonly editing = signal<ProformaResponseDto | null>(null);
  readonly saving = signal(false);
  readonly modalError = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    idPedido: [0, [Validators.min(1)]],
    numero: [''],
    validezDias: [15],
    estado: ['Emitida'],
    archivoPdf: [''],
  });

  readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.proformas();
    return this.proformas().filter(
      (pr) =>
        (pr.numero ?? '').toLowerCase().includes(q) ||
        (pr.estado ?? '').toLowerCase().includes(q) ||
        this.getPedidoInfo(pr.idPedido).toLowerCase().includes(q)
    );
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      proformas: this.service.obtenerProformas(),
      pedidos: this.service.obtenerPedidos().pipe(catchError(() => of([]))),
      clientes: this.clientesService.obtenerClientes().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ proformas, pedidos, clientes }) => {
        this.proformas.set(proformas);
        this.pedidos.set(pedidos);
        this.clientes.set(clientes);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractApiError(err, 'No se pudo cargar las proformas.'));
        this.loading.set(false);
      },
    });
  }

  getPedido(idPedido: number | null): PedidoResponseDto | undefined {
    return this.pedidos().find((p) => p.idPedido === idPedido);
  }

  getPedidoInfo(idPedido: number | null): string {
    const p = this.getPedido(idPedido);
    if (!p) return idPedido ? `#${idPedido}` : '—';
    const c = this.clientes().find((cl) => cl.idCliente === p.idCliente);
    return `${p.codigo || '#' + p.idPedido}${c?.nombre ? ' · ' + c.nombre : ''}`;
  }

  openCreate(): void {
    this.editing.set(null);
    this.modalError.set(null);
    this.form.reset({
      idPedido: this.pedidos()[0]?.idPedido ?? 0,
      numero: '',
      validezDias: 15,
      estado: 'Emitida',
      archivoPdf: '',
    });
    this.modalOpen.set(true);
  }

  openEdit(pr: ProformaResponseDto): void {
    this.editing.set(pr);
    this.modalError.set(null);
    this.form.reset({
      idPedido: pr.idPedido ?? 0,
      numero: pr.numero ?? '',
      validezDias: pr.validezDias ?? 15,
      estado: pr.estado ?? 'Emitida',
      archivoPdf: pr.archivoPdf ?? '',
    });
    this.modalOpen.set(true);
  }

  save(): void {
    const v = this.form.getRawValue();
    const editing = this.editing();
    if (!editing && (!v.idPedido || v.idPedido < 1)) {
      this.modalError.set('Selecciona un pedido válido.');
      return;
    }

    this.saving.set(true);
    this.modalError.set(null);

    const req$ = editing
      ? this.service.modificarProforma(editing.idProforma, {
          numero: v.numero.trim() || null,
          validezDias: v.validezDias ? Number(v.validezDias) : null,
          estado: v.estado,
          archivoPdf: v.archivoPdf.trim() || null,
        })
      : this.service.crearProforma({
          idPedido: Number(v.idPedido),
          numero: v.numero.trim() || null,
          validezDias: v.validezDias ? Number(v.validezDias) : null,
          estado: v.estado,
          archivoPdf: v.archivoPdf.trim() || null,
        });

    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.toast.success(editing ? 'Proforma actualizada.' : 'Proforma emitida correctamente.');
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.modalError.set(extractApiError(err, 'No se pudo guardar la proforma.'));
      },
    });
  }

  shareWhatsApp(pr: ProformaResponseDto): void {
    const p = this.getPedido(pr.idPedido);
    const c = this.clientes().find((cl) => cl.idCliente === p?.idCliente);
    const msg = encodeURIComponent(
      `Hola ${c?.nombre ?? ''}, le enviamos su proforma ${pr.numero ?? ''} de Viza Design por un total de Bs ${p?.total ?? 0}.`
    );
    const phone = (c?.telefono ?? '').replace(/\D/g, '');
    window.open(`https://wa.me/${phone}?text=${msg}`, '_blank', 'noopener');
  }

  shareEmail(pr: ProformaResponseDto): void {
    const p = this.getPedido(pr.idPedido);
    const c = this.clientes().find((cl) => cl.idCliente === p?.idCliente);
    const subject = encodeURIComponent(`Proforma ${pr.numero ?? ''} — Viza Design`);
    const body = encodeURIComponent(
      `Estimado(a) ${c?.nombre ?? 'cliente'}, adjuntamos los detalles de su proforma ${pr.numero ?? ''} (Total: Bs ${p?.total ?? 0}).`
    );
    window.location.href = `mailto:${c?.correo ?? ''}?subject=${subject}&body=${body}`;
  }

  printProforma(): void {
    window.print();
  }
}

