import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-phase-placeholder-page',
  standalone: true,
  template: `
    <section class="card">
      <span class="badge badge-info">{{ phaseLabel }}</span>
      <h2 class="placeholder-title">{{ pageTitle }}</h2>
      <p class="placeholder-desc">
        Área autenticada do perfil <strong>{{ auth.currentRoleLabel() }}</strong>. Esta tela será implementada na
        {{ phaseLabel }} conforme o cronograma de entregas.
      </p>
    </section>
  `,
  styles: [
    `
      .placeholder-title {
        margin: 12px 0 8px;
        font-size: 18px;
      }

      .placeholder-desc {
        margin: 0;
        color: var(--color-text-muted);
      }
    `,
  ],
})
export class PhasePlaceholderPageComponent {
  private readonly route = inject(ActivatedRoute);
  readonly auth = inject(AuthService);

  readonly pageTitle = (this.route.snapshot.data['title'] as string | undefined) ?? 'Módulo em construção';
  readonly phaseLabel = (this.route.snapshot.data['phase'] as string | undefined) ?? 'Próxima fase';
}
