import { Component, computed, input } from '@angular/core';

export type SkeletonVariant = 'table' | 'cards' | 'form' | 'grid' | 'line';

@Component({
  selector: 'app-skeleton',
  standalone: true,
  template: `
    <div class="sk-wrapper" [attr.aria-busy]="true" aria-label="Cargando contenido...">
      @switch (variant()) {
        @case ('cards') {
          <div class="sk-cards" [style.--sk-cols]="cols()">
            @for (i of items(); track i) {
              <div class="sk-card glass-panel">
                <span class="skeleton sk-h-lg sk-w-35"></span>
                <span class="skeleton sk-h-sm sk-w-65"></span>
              </div>
            }
          </div>
        }
        @case ('table') {
          <div class="table-card">
            <div class="sk-table-head">
              @for (c of colItems(); track c) {
                <span class="skeleton sk-h-sm"></span>
              }
            </div>
            <div class="sk-table-body">
              @for (r of items(); track r) {
                <div class="sk-table-row" [style.--sk-cols]="cols()">
                  @for (c of colItems(); track c) {
                    <span class="skeleton sk-h-md" [class.sk-w-70]="(c + r) % 2 === 0"></span>
                  }
                </div>
              }
            </div>
          </div>
        }
        @case ('grid') {
          <div class="sk-grid" [style.--sk-cols]="cols()">
            @for (i of items(); track i) {
              <div class="sk-grid-card glass-panel">
                <div class="sk-grid-head">
                  <span class="skeleton sk-h-md sk-w-55"></span>
                  <span class="skeleton sk-pill"></span>
                </div>
                <span class="skeleton sk-h-sm sk-w-85"></span>
                <span class="skeleton sk-h-sm sk-w-60"></span>
                <span class="skeleton sk-h-btn"></span>
              </div>
            }
          </div>
        }
        @case ('form') {
          <div class="sk-form glass-panel">
            @for (i of items(); track i) {
              <div class="sk-field">
                <span class="skeleton sk-h-sm sk-w-35"></span>
                <span class="skeleton sk-h-input"></span>
              </div>
            }
          </div>
        }
        @default {
          <div class="sk-lines">
            @for (i of items(); track i) {
              <span class="skeleton sk-h-md" [class.sk-w-70]="i % 2 === 1"></span>
            }
          </div>
        }
      }
    </div>
  `,
  styles: [
    `
      .sk-wrapper {
        width: 100%;
      }
      .sk-cards {
        display: grid;
        grid-template-columns: repeat(var(--sk-cols, 4), minmax(0, 1fr));
        gap: 1rem;
      }
      .sk-card {
        padding: 1.25rem;
        display: flex;
        flex-direction: column;
        gap: 0.7rem;
      }
      .sk-table-head {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(80px, 1fr));
        gap: 1rem;
        padding: 0.95rem 1.2rem;
        background: var(--surface-muted);
        border-bottom: 1px solid var(--border-subtle);
      }
      .sk-table-body {
        display: flex;
        flex-direction: column;
      }
      .sk-table-row {
        display: grid;
        grid-template-columns: repeat(var(--sk-cols, 4), minmax(0, 1fr));
        gap: 1rem;
        padding: 1rem 1.2rem;
        border-bottom: 1px solid var(--border-subtle);
      }
      .sk-table-row:last-child {
        border-bottom: none;
      }
      .sk-grid {
        display: grid;
        grid-template-columns: repeat(var(--sk-cols, 3), minmax(0, 1fr));
        gap: 1rem;
      }
      .sk-grid-card {
        padding: 1.2rem;
        display: flex;
        flex-direction: column;
        gap: 0.8rem;
      }
      .sk-grid-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 0.75rem;
      }
      .sk-form {
        padding: 1.4rem;
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 1rem;
      }
      .sk-field {
        display: flex;
        flex-direction: column;
        gap: 0.45rem;
      }
      .sk-lines {
        display: flex;
        flex-direction: column;
        gap: 0.65rem;
      }
      .sk-h-sm {
        height: 12px;
      }
      .sk-h-md {
        height: 16px;
      }
      .sk-h-lg {
        height: 30px;
      }
      .sk-h-input {
        height: 40px;
      }
      .sk-h-btn {
        height: 36px;
        margin-top: 0.25rem;
        border-radius: var(--radius-md);
      }
      .sk-pill {
        width: 72px;
        height: 22px;
        border-radius: var(--radius-pill);
      }
      .sk-w-35 {
        width: 35%;
      }
      .sk-w-55 {
        width: 55%;
      }
      .sk-w-60 {
        width: 60%;
      }
      .sk-w-65 {
        width: 65%;
      }
      .sk-w-70 {
        width: 70%;
      }
      .sk-w-85 {
        width: 85%;
      }
      @media (max-width: 900px) {
        .sk-cards,
        .sk-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @media (max-width: 600px) {
        .sk-cards,
        .sk-grid,
        .sk-form {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class SkeletonComponent {
  readonly variant = input<SkeletonVariant>('table');
  readonly rows = input<number>(5);
  readonly cols = input<number>(4);

  readonly items = computed(() => Array.from({ length: this.rows() }, (_, i) => i));
  readonly colItems = computed(() => Array.from({ length: this.cols() }, (_, i) => i));
}

