import { Component, computed, input, output } from '@angular/core';
import { NormalizedHttpError } from '../../core/models/common.model';

@Component({
  selector: 'app-error-banner',
  standalone: true,
  template: `
    @if (displayMessage()) {
      <div class="alert" [class]="alertClass()" role="alert">
        <div class="error-row">
          <div>
            <strong>{{ title() }}</strong>
            <p class="error-msg">{{ displayMessage() }}</p>
          </div>
          @if (retryLabel()) {
            <button type="button" class="btn btn-secondary" (click)="retry.emit()">
              {{ retryLabel() }}
            </button>
          }
        </div>
      </div>
    }
  `,
  styles: [
    `
      .error-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }

      .error-msg {
        margin: 4px 0 0;
      }
    `,
  ],
})
export class ErrorBannerComponent {
  readonly error = input<NormalizedHttpError | null>(null);
  readonly message = input<string>('');
  readonly retryLabel = input<string>('');
  readonly retry = output<void>();

  readonly displayMessage = computed(() => this.error()?.message || this.message());

  readonly title = computed(() => {
    const status = this.error()?.status;
    if (status === 409) return 'Conflito de regra de negócio';
    if (status === 403) return 'Acesso negado';
    if (status === 404) return 'Não encontrado';
    if (status === 400) return 'Dados inválidos';
    return 'Atenção';
  });

  readonly alertClass = computed(() => {
    const status = this.error()?.status;
    return status === 409 ? 'alert-warn' : 'alert-error';
  });
}
