import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    @if (open()) {
      <div class="dialog-backdrop" role="dialog" aria-modal="true">
        <div class="dialog-card card">
          <h3>{{ title() }}</h3>
          <p class="dialog-message">{{ message() }}</p>
          <div class="dialog-actions">
            <button type="button" class="btn btn-secondary" [disabled]="busy()" (click)="cancelled.emit()">
              {{ cancelLabel() }}
            </button>
            <button
              type="button"
              class="btn"
              [class.btn-danger]="danger()"
              [class.btn-primary]="!danger()"
              [disabled]="busy()"
              (click)="confirmed.emit()"
            >
              {{ confirmLabel() }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .dialog-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        z-index: 1000;
      }

      .dialog-card {
        width: 100%;
        max-width: 440px;
      }

      .dialog-message {
        color: var(--color-text-muted);
        margin-bottom: 20px;
      }

      .dialog-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
      }
    `,
  ],
})
export class ConfirmDialogComponent {
  readonly open = input<boolean>(false);
  readonly title = input<string>('Confirmar ação');
  readonly message = input<string>('');
  readonly confirmLabel = input<string>('Confirmar');
  readonly cancelLabel = input<string>('Cancelar');
  readonly danger = input<boolean>(false);
  readonly busy = input<boolean>(false);
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
}
