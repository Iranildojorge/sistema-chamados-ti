import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-not-found-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="status-page">
      <div class="card status-card">
        <span class="badge badge-neutral">HTTP 404</span>
        <h1>Página não encontrada</h1>
        <p>O endereço informado não existe ou foi removido.</p>
        <a class="btn btn-primary" [routerLink]="auth.isAuthenticated() ? auth.getHomeRoute() : '/login'">
          {{ auth.isAuthenticated() ? 'Ir para página inicial' : 'Ir para Login' }}
        </a>
      </div>
    </div>
  `,
  styles: [
    `
      .status-page {
        min-height: 70vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
      }

      .status-card {
        max-width: 460px;
        text-align: center;
        padding: 32px;
      }

      .status-card h1 {
        margin: 12px 0 8px;
        font-size: 20px;
      }

      .status-card p {
        color: var(--color-text-muted);
        margin-bottom: 20px;
      }
    `,
  ],
})
export class NotFoundPageComponent {
  readonly auth = inject(AuthService);
}
