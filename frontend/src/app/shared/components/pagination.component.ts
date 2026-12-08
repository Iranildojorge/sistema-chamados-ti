import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-pagination',
  standalone: true,
  template: `
    @if (totalPages() > 1) {
      <div class="pagination-bar">
        <span class="pagination-info">
          Página {{ page() + 1 }} de {{ totalPages() }} ({{ totalElements() }} registros)
        </span>
        <div class="pagination-actions">
          <button
            type="button"
            class="btn btn-secondary"
            [disabled]="first()"
            (click)="pageChange.emit(page() - 1)"
          >
            Anterior
          </button>
          <button
            type="button"
            class="btn btn-secondary"
            [disabled]="last()"
            (click)="pageChange.emit(page() + 1)"
          >
            Próxima
          </button>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .pagination-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-top: 16px;
        padding-top: 12px;
        border-top: 1px solid var(--color-border-subtle);
      }

      .pagination-info {
        color: var(--color-text-muted);
        font-size: 13px;
      }

      .pagination-actions {
        display: flex;
        gap: 8px;
      }
    `,
  ],
})
export class PaginationComponent {
  readonly page = input<number>(0);
  readonly totalPages = input<number>(0);
  readonly totalElements = input<number>(0);
  readonly first = input<boolean>(true);
  readonly last = input<boolean>(true);
  readonly pageChange = output<number>();
}
