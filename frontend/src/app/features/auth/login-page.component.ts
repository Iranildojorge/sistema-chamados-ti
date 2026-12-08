import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { NormalizedHttpError } from '../../core/models/common.model';
import { ErrorBannerComponent } from '../../shared/components/error-banner.component';
import {
  applyFieldErrorsToForm,
  getControlErrorMessage,
  normalizeHttpError,
} from '../../shared/utils/form-error-mapper';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, ErrorBannerComponent],
  template: `
    <div class="login-wrap">
      <section class="login-box card" aria-labelledby="login-heading">
        <header class="login-header">
          <h1 id="login-heading">Suporte TI — Acesso ao Sistema</h1>
          <p class="login-subtitle">Entre com suas credenciais institucionais</p>
        </header>

        @if (sessionExpired()) {
          <div class="alert alert-warn" role="status">
            Sua sessão expirou ou foi invalidada. Faça login novamente para continuar.
          </div>
        }

        <app-error-banner [error]="apiError()" />

        <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
          <div class="form-field">
            <label class="form-label" for="login">E-mail ou Matrícula</label>
            <input
              id="login"
              type="text"
              formControlName="login"
              class="form-control"
              [class.is-invalid]="!!fieldError('login', 'E-mail ou matrícula')"
              placeholder="usuario@empresa.com ou matrícula"
              autocomplete="username"
            />
            @if (fieldError('login', 'E-mail ou matrícula'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>

          <div class="form-field">
            <label class="form-label" for="senha">Senha</label>
            <input
              id="senha"
              type="password"
              formControlName="senha"
              class="form-control"
              [class.is-invalid]="!!fieldError('senha', 'Senha')"
              placeholder="••••••••"
              autocomplete="current-password"
            />
            @if (fieldError('senha', 'Senha'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>

          <button type="submit" class="btn btn-primary btn-block" [disabled]="submitting()">
            {{ submitting() ? 'Entrando...' : 'Entrar' }}
          </button>
        </form>
      </section>
    </div>
  `,
  styles: [
    `
      .login-wrap {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        background: var(--color-bg);
      }

      .login-box {
        width: 100%;
        max-width: 400px;
        padding: 32px;
        border-radius: var(--radius-xl);
      }

      .login-header {
        text-align: center;
        margin-bottom: 24px;
      }

      .login-header h1 {
        font-size: 20px;
        font-weight: 700;
        color: var(--color-text);
        margin-bottom: 8px;
      }

      .login-subtitle {
        font-size: 13px;
        color: var(--color-text-muted);
        margin: 0;
      }
    `,
  ],
})
export class LoginPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly submitting = signal(false);
  readonly apiError = signal<NormalizedHttpError | null>(null);
  readonly sessionExpired = signal(false);

  readonly form = this.fb.nonNullable.group({
    login: ['', [Validators.required]],
    senha: ['', [Validators.required]],
  });

  ngOnInit(): void {
    this.sessionExpired.set(this.route.snapshot.queryParamMap.get('expired') === 'true');
  }

  fieldError(controlName: 'login' | 'senha', label: string): string | null {
    return getControlErrorMessage(this.form, controlName, label);
  }

  onSubmit(): void {
    this.apiError.set(null);
    this.sessionExpired.set(false);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.submitting()) {
      return;
    }

    this.submitting.set(true);
    const { login, senha } = this.form.getRawValue();

    this.authService
      .login({ login: login.trim(), senha })
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (response) => {
          const destino = this.authService.getHomeRouteByRole(response.papel);
          void this.router.navigate([destino], { replaceUrl: true });
        },
        error: (err: unknown) => {
          const normalized = normalizeHttpError(err);
          if (normalized.fieldErrors.length > 0) {
            applyFieldErrorsToForm(this.form, normalized.fieldErrors);
          }
          this.apiError.set(normalized);
        },
      });
  }
}
