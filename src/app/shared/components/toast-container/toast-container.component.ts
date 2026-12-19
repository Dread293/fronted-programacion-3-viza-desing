import { Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="toast-stack" aria-live="polite" aria-atomic="true">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast-item" [class]="'toast-' + toast.type" role="status">
          <app-icon
            [name]="
              toast.type === 'success'
                ? 'check'
                : toast.type === 'error'
                  ? 'alert'
                  : toast.type === 'warning'
                    ? 'clock'
                    : 'shield'
            "
            [size]="16"
          />
          <span class="toast-msg">{{ toast.message }}</span>
          <button
            type="button"
            class="toast-close"
            (click)="toastService.dismiss(toast.id)"
            aria-label="Cerrar notificación"
          >
            <app-icon name="x" [size]="14" />
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .toast-stack {
        position: fixed;
        right: 1.25rem;
        bottom: 1.25rem;
        z-index: 9999;
        display: flex;
        flex-direction: column;
        gap: 0.6rem;
        max-width: min(92vw, 390px);
        pointer-events: none;
      }
      .toast-item {
        pointer-events: auto;
        display: flex;
        align-items: center;
        gap: 0.65rem;
        padding: 0.8rem 0.95rem;
        border-radius: var(--radius-md);
        background: var(--surface-card-strong);
        backdrop-filter: blur(22px) saturate(180%);
        -webkit-backdrop-filter: blur(22px) saturate(180%);
        border: 1px solid var(--border-strong);
        box-shadow: var(--shadow-lg);
        font-size: 0.86rem;
        font-weight: 500;
        color: var(--text-primary);
        animation: toastIn 0.22s ease;
      }
      .toast-success {
        border-left: 4px solid #16a34a;
      }
      .toast-error {
        border-left: 4px solid #dc2626;
      }
      .toast-warning {
        border-left: 4px solid #f59e0b;
      }
      .toast-info {
        border-left: 4px solid var(--brand-red);
      }
      .toast-msg {
        flex: 1;
        line-height: 1.35;
      }
      .toast-close {
        border: none;
        background: transparent;
        color: var(--text-muted);
        cursor: pointer;
        padding: 0.2rem;
        border-radius: 6px;
        display: inline-flex;
      }
      .toast-close:hover {
        background: var(--surface-muted);
        color: var(--text-primary);
      }
      @keyframes toastIn {
        from {
          opacity: 0;
          transform: translateY(10px) scale(0.98);
        }
        to {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }
    `,
  ],
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}

