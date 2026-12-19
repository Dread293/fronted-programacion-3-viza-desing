import { Component, input, output } from '@angular/core';
import { ModalComponent } from '../modal/modal.component';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [ModalComponent],
  template: `
    <app-modal [open]="open()" [title]="title()" (closed)="cancelled.emit()">
      <div modal-body>
        <p class="confirm-text">{{ message() }}</p>
      </div>
      <div modal-footer class="confirm-actions">
        <button type="button" class="btn btn-secondary" [disabled]="loading()" (click)="cancelled.emit()">
          Cancelar
        </button>
        <button type="button" class="btn btn-danger" [disabled]="loading()" (click)="confirmed.emit()">
          @if (loading()) {
            Procesando...
          } @else {
            {{ confirmLabel() }}
          }
        </button>
      </div>
    </app-modal>
  `,
  styles: [
    `
      .confirm-text {
        color: var(--text-secondary);
        line-height: 1.5;
      }
      .confirm-actions {
        display: flex;
        gap: 0.65rem;
      }
    `,
  ],
})
export class ConfirmDialogComponent {
  readonly open = input<boolean>(false);
  readonly title = input<string>('Confirmar acción');
  readonly message = input<string>('¿Estás seguro de continuar?');
  readonly confirmLabel = input<string>('Eliminar');
  readonly loading = input<boolean>(false);
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
}

