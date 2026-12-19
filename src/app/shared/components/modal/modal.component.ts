import { Component, ElementRef, effect, input, output, viewChild } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [IconComponent],
  template: `
    <dialog
      #dialogEl
      class="viza-dialog"
      [class.dialog-lg]="size() === 'lg'"
      (cancel)="onCancel($event)"
      (click)="onBackdropClick($event)"
    >
      <div class="dialog-inner">
        <div class="dialog-header">
          <h2>{{ title() }}</h2>
          <button type="button" class="btn btn-ghost btn-icon" (click)="closed.emit()" aria-label="Cerrar">
            <app-icon name="x" [size]="18" />
          </button>
        </div>
        <div class="dialog-body">
          <ng-content select="[modal-body]" />
          <ng-content />
        </div>
        <div class="dialog-footer">
          <ng-content select="[modal-footer]" />
        </div>
      </div>
    </dialog>
  `,
})
export class ModalComponent {
  readonly open = input<boolean>(false);
  readonly title = input<string>('');
  readonly size = input<'md' | 'lg'>('md');
  readonly closed = output<void>();

  private readonly dialogRef = viewChild<ElementRef<HTMLDialogElement>>('dialogEl');

  constructor() {
    effect(() => {
      const dialog = this.dialogRef()?.nativeElement;
      if (!dialog) return;
      if (this.open()) {
        if (!dialog.open) {
          dialog.showModal();
        }
      } else if (dialog.open) {
        dialog.close();
      }
    });
  }

  onCancel(event: Event): void {
    event.preventDefault();
    this.closed.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    const dialog = this.dialogRef()?.nativeElement;
    if (event.target === dialog) {
      this.closed.emit();
    }
  }
}

