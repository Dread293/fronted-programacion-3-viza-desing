import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ClientesService } from '../../services/clientes.service';
import { ClienteConPedidosResponseDto, ClienteResponseDto } from '../../models/clientes.models';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { extractApiError } from '../../../../shared/utils/http-error.util';

@Component({
  selector: 'app-clientes-list',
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
  templateUrl: './clientes-list.component.html',
})
export class ClientesListComponent implements OnInit {
  private readonly service = inject(ClientesService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly clientes = signal<ClienteResponseDto[]>([]);
  readonly search = signal('');

  readonly modalOpen = signal(false);
  readonly editing = signal<ClienteResponseDto | null>(null);
  readonly saving = signal(false);
  readonly modalError = signal<string | null>(null);

  readonly historyOpen = signal(false);
  readonly historyLoading = signal(false);
  readonly historyData = signal<ClienteConPedidosResponseDto | null>(null);

  readonly deleteTarget = signal<ClienteResponseDto | null>(null);
  readonly deleting = signal(false);

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required]],
    empresa: [''],
    nitCi: [''],
    telefono: [''],
    correo: ['', [Validators.email]],
    direccion: [''],
  });

  readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.clientes();
    return this.clientes().filter(
      (c) =>
        (c.nombre ?? '').toLowerCase().includes(q) ||
        (c.empresa ?? '').toLowerCase().includes(q) ||
        (c.nitCi ?? '').toLowerCase().includes(q) ||
        (c.telefono ?? '').toLowerCase().includes(q) ||
        (c.correo ?? '').toLowerCase().includes(q)
    );
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.obtenerClientes().subscribe({
      next: (data) => {
        this.clientes.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractApiError(err, 'No se pudo cargar la lista de clientes.'));
        this.loading.set(false);
      },
    });
  }

  openCreate(): void {
    this.editing.set(null);
    this.modalError.set(null);
    this.form.reset({ nombre: '', empresa: '', nitCi: '', telefono: '', correo: '', direccion: '' });
    this.modalOpen.set(true);
  }

  openEdit(c: ClienteResponseDto): void {
    this.editing.set(c);
    this.modalError.set(null);
    this.form.reset({
      nombre: c.nombre ?? '',
      empresa: c.empresa ?? '',
      nitCi: c.nitCi ?? '',
      telefono: c.telefono ?? '',
      correo: c.correo ?? '',
      direccion: c.direccion ?? '',
    });
    this.modalOpen.set(true);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const dto = {
      nombre: v.nombre.trim() || null,
      empresa: v.empresa.trim() || null,
      nitCi: v.nitCi.trim() || null,
      telefono: v.telefono.trim() || null,
      correo: v.correo.trim() || null,
      direccion: v.direccion.trim() || null,
    };
    const editing = this.editing();
    this.saving.set(true);
    this.modalError.set(null);

    const req$ = editing
      ? this.service.modificarCliente(editing.idCliente, dto)
      : this.service.crearCliente(dto);

    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.toast.success(editing ? 'Cliente actualizado.' : 'Cliente registrado.');
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.modalError.set(extractApiError(err, 'No se pudo guardar el cliente.'));
      },
    });
  }

  openHistory(c: ClienteResponseDto): void {
    this.historyData.set(null);
    this.historyLoading.set(true);
    this.historyOpen.set(true);
    this.service.obtenerPedidosCliente(c.idCliente).subscribe({
      next: (data) => {
        this.historyData.set(data);
        this.historyLoading.set(false);
      },
      error: (err) => {
        this.historyLoading.set(false);
        this.historyOpen.set(false);
        this.toast.error(extractApiError(err, 'No se pudo consultar el historial del cliente.'));
      },
    });
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleting.set(true);
    this.service.eliminarCliente(target.idCliente).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.toast.success('Cliente eliminado.');
        this.load();
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.toast.error(extractApiError(err, 'No se pudo eliminar el cliente.'));
      },
    });
  }
}

