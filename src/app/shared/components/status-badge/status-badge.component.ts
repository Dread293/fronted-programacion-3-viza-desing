import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span class="glass-badge" [class]="badgeClass()">
      <span class="dot" aria-hidden="true"></span>
      {{ label() || value() || '—' }}
    </span>
  `,
  styles: [
    `
      .dot {
        width: 6px;
        height: 6px;
        border-radius: 999px;
        background: currentColor;
        opacity: 0.9;
      }
    `,
  ],
})
export class StatusBadgeComponent {
  readonly value = input<string | boolean | null | undefined>('');
  readonly label = input<string | undefined>(undefined);

  readonly badgeClass = computed(() => {
    const raw = this.value();
    if (typeof raw === 'boolean') {
      return raw ? 'badge-success' : 'badge-neutral';
    }
    const v = (raw ?? '').toString().trim().toLowerCase();
    if (
      [
        'completada',
        'completado',
        'terminado',
        'entregado',
        'aprobado',
        'listo para taller',
        'activo',
        'activa',
        'operativo',
        'ok',
        'entrada',
        'emitida',
        'vigente',
      ].includes(v)
    ) {
      return 'badge-success';
    }
    if (['proceso', 'en proceso', 'en revisión', 'en revision', 'enviada', 'alta'].includes(v)) {
      return 'badge-progress';
    }
    if (['pendiente', 'por diseñar', 'por disenar', 'media', 'mantenimiento', 'en espera'].includes(v)) {
      return 'badge-pending';
    }
    if (
      [
        'vencido',
        'cancelado',
        'rechazado',
        'stock bajo',
        'inactivo',
        'inactiva',
        'urgente',
        'salida',
        'fuera de servicio',
        'averiado',
      ].includes(v)
    ) {
      return 'badge-danger';
    }
    return 'badge-neutral';
  });
}

