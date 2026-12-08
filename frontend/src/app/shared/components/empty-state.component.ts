import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  template: `
    <div class="empty-box">
      <h4 class="empty-title">{{ title() }}</h4>
      <p class="empty-description">{{ description() }}</p>
      @if (actionLabel()) {
        <button type="button" class="btn btn-secondary" (click)="action.emit()">
          {{ actionLabel() }}
        </button>
      }
    </div>
  `,
  styles: [
    `
      .empty-box {
        text-align: center;
        padding: 36px 20px;
        border: 1px dashed var(--color-border);
        border-radius: var(--radius-lg);
        background: var(--color-surface);
      }

      .empty-title {
        margin: 0 0 6px;
        font-size: 16px;
        color: var(--color-text-strong);
      }

      .empty-description {
        margin: 0 0 16px;
        color: var(--color-text-muted);
      }
    `,
  ],
})
export class EmptyStateComponent {
  readonly title = input<string>('Nenhum registro encontrado');
  readonly description = input<string>('Não há dados para exibir com os critérios atuais.');
  readonly actionLabel = input<string>('');
  readonly action = output<void>();
}
