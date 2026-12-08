import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-forbidden-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="status-page">
      <div class="card status-card">
        <span class="badge badge-warn">HTTP 403</span>
        <h1>Acesso não autorizado</h1>
        <p>
          O seu perfil atual ({{ auth.currentRoleLabel() || 'não identificado' }}) não possui permissão para
          acessar esta área do sistema.
        </p>
        <a class="btn btn-primary" [routerLink]="auth.getHomeRoute()">Voltar para minha página inicial</a>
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
        max-width: 480px;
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
export class ForbiddenPageComponent {
  readonly auth = inject(AuthService);
}
