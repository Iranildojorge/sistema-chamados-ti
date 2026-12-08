import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, concatMap, finalize, from, of, toArray } from 'rxjs';
import { AnexoResponse } from '../../core/models/anexo.model';
import { CategoriaResponse } from '../../core/models/categoria.model';
import { ChamadoDetalheResponse } from '../../core/models/chamado.model';
import { NormalizedHttpError, Prioridade } from '../../core/models/common.model';
import { AnexoApiService } from '../../core/services/anexo-api.service';
import { CategoriaApiService } from '../../core/services/categoria-api.service';
import { ChamadoApiService } from '../../core/services/chamado-api.service';
import { NotificacaoApiService } from '../../core/services/notificacao-api.service';
import { ErrorBannerComponent } from '../../shared/components/error-banner.component';
import { LoadingStateComponent } from '../../shared/components/loading-state.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { formatFileSize, validateAttachmentFile } from '../../shared/utils/file-validator';
import {
  applyFieldErrorsToForm,
  getControlErrorMessage,
  normalizeHttpError,
  notBlankValidator,
} from '../../shared/utils/form-error-mapper';

interface FailedAttachment {
  fileName: string;
  message: string;
}

@Component({
  selector: 'app-abrir-chamado-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ErrorBannerComponent,
    LoadingStateComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Abrir Novo Chamado</h1>
        <p class="page-subtitle">Descreva sua solicitação de suporte de TI e anexe evidências opcionais</p>
      </div>
      <a class="btn btn-secondary" routerLink="/solicitante/chamados">Voltar para Meus Chamados</a>
    </div>

    @if (createdChamado(); as chamado) {
      <section class="card" aria-live="polite">
        <div class="alert alert-success">
          <strong>Chamado aberto com sucesso!</strong>
          Protocolo gerado: <span class="protocolo-code">{{ chamado.protocolo }}</span>
        </div>

        <div class="created-summary">
          <p><strong>Título:</strong> {{ chamado.titulo }}</p>
          <p><strong>Categoria:</strong> {{ chamado.categoriaNome }} · <strong>Setor:</strong> {{ chamado.setor }}</p>
          <p><strong>Status atual:</strong> <app-status-badge [status]="chamado.status" /></p>
        </div>

        @if (uploadedAnexos().length > 0) {
          <div class="alert alert-info">
            {{ uploadedAnexos().length }} anexo(s) enviado(s) com sucesso para este chamado.
          </div>
        }

        @if (failedAnexos().length > 0) {
          <div class="alert alert-warn" role="alert">
            <strong>O chamado foi criado, mas alguns anexos foram recusados:</strong>
            <ul class="error-list">
              @for (falha of failedAnexos(); track falha.fileName) {
                <li><strong>{{ falha.fileName }}:</strong> {{ falha.message }}</li>
              }
            </ul>
            <p class="hint-text">Você pode reenviar anexos válidos na tela de detalhes do chamado.</p>
          </div>
        }

        <div class="actions-row">
          <a class="btn btn-primary" [routerLink]="['/chamados', chamado.id]">Ver Detalhes do Chamado</a>
          <a class="btn btn-secondary" routerLink="/solicitante/chamados">Ir para Meus Chamados</a>
          <button type="button" class="btn btn-secondary" (click)="resetarParaNovoChamado()">
            Abrir Outro Chamado
          </button>
        </div>
      </section>
    } @else {
      <section class="card">
        @if (loadingCategorias()) {
          <app-loading-state message="Carregando categorias ativas..." />
        } @else {
          <app-error-banner
            [error]="categoriasError()"
            retryLabel="Recarregar categorias"
            (retry)="carregarCategorias()"
          />

          <app-error-banner [error]="apiError()" />

          @if (!categoriasError() && categorias().length === 0) {
            <div class="alert alert-warn">
              Não há categorias ativas cadastradas no momento. Contate o administrador para liberar a abertura.
            </div>
          }

          <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
            <div class="form-field">
              <label class="form-label" for="titulo">Título *</label>
              <input
                id="titulo"
                type="text"
                class="form-control"
                formControlName="titulo"
                maxlength="150"
                [class.is-invalid]="!!fieldError('titulo', 'Título')"
                placeholder="Resumo objetivo do problema (até 150 caracteres)"
              />
              @if (fieldError('titulo', 'Título'); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>

            <div class="form-grid-2">
              <div class="form-field">
                <label class="form-label" for="categoriaId">Categoria *</label>
                <select
                  id="categoriaId"
                  class="form-control"
                  formControlName="categoriaId"
                  [class.is-invalid]="!!fieldError('categoriaId', 'Categoria')"
                >
                  <option value="">Selecione uma categoria</option>
                  @for (cat of categorias(); track cat.id) {
                    <option [value]="cat.id">
                      {{ cat.nome }}@if (cat.equipeResponsavelNome) { ({{ cat.equipeResponsavelNome }})}
                    </option>
                  }
                </select>
                @if (fieldError('categoriaId', 'Categoria'); as msg) {
                  <span class="field-error">{{ msg }}</span>
                }
              </div>

              <div class="form-field">
                <label class="form-label" for="prioridade">Prioridade *</label>
                <select
                  id="prioridade"
                  class="form-control"
                  formControlName="prioridade"
                  [class.is-invalid]="!!fieldError('prioridade', 'Prioridade')"
                >
                  <option value="">Selecione a prioridade</option>
                  <option value="BAIXA">BAIXA</option>
                  <option value="MEDIA">MEDIA</option>
                  <option value="ALTA">ALTA</option>
                </select>
                @if (fieldError('prioridade', 'Prioridade'); as msg) {
                  <span class="field-error">{{ msg }}</span>
                }
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-field">
                <label class="form-label" for="setor">Setor *</label>
                <input
                  id="setor"
                  type="text"
                  class="form-control"
                  formControlName="setor"
                  maxlength="100"
                  [class.is-invalid]="!!fieldError('setor', 'Setor')"
                  placeholder="Ex.: Laboratório de Redes, Financeiro"
                />
                @if (fieldError('setor', 'Setor'); as msg) {
                  <span class="field-error">{{ msg }}</span>
                }
              </div>

              <div class="form-field">
                <label class="form-label" for="equipamento">Equipamento (opcional)</label>
                <input
                  id="equipamento"
                  type="text"
                  class="form-control"
                  formControlName="equipamento"
                  maxlength="120"
                  [class.is-invalid]="!!fieldError('equipamento', 'Equipamento')"
                  placeholder="Ex.: Notebook Dell, Impressora HP-204"
                />
                @if (fieldError('equipamento', 'Equipamento'); as msg) {
                  <span class="field-error">{{ msg }}</span>
                }
              </div>
            </div>

            <div class="form-field">
              <label class="form-label" for="descricao">Descrição detalhada *</label>
              <textarea
                id="descricao"
                rows="4"
                class="form-control"
                formControlName="descricao"
                [class.is-invalid]="!!fieldError('descricao', 'Descrição')"
                placeholder="Descreva o ocorrido, mensagens de erro e impacto"
              ></textarea>
              @if (fieldError('descricao', 'Descrição'); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>

            <div class="form-field">
              <label class="form-label" for="anexos">Anexos (opcional — PNG, JPG, JPEG, PDF ou TXT até 5 MB)</label>
              <input
                id="anexos"
                type="file"
                class="form-control"
                multiple
                accept=".png,.jpg,.jpeg,.pdf,.txt"
                (change)="onFilesSelected($event)"
              />

              @if (attachmentErrors().length > 0) {
                <div class="alert alert-error file-errors" role="alert">
                  @for (err of attachmentErrors(); track err) {
                    <div>{{ err }}</div>
                  }
                </div>
              }

              @if (selectedFiles().length > 0) {
                <ul class="selected-files">
                  @for (file of selectedFiles(); track file.name + file.size; let i = $index) {
                    <li class="selected-file-item">
                      <span>{{ file.name }} ({{ formatSize(file.size) }})</span>
                      <button
                        type="button"
                        class="btn btn-secondary btn-sm"
                        [disabled]="submitting()"
                        (click)="removerArquivo(i)"
                      >
                        Remover
                      </button>
                    </li>
                  }
                </ul>
              }
            </div>

            <div class="actions-row">
              <button
                type="submit"
                class="btn btn-primary"
                [disabled]="submitting() || categorias().length === 0"
              >
                {{ submitting() ? 'Enviando chamado...' : 'Abrir Chamado' }}
              </button>
              <a class="btn btn-secondary" routerLink="/solicitante/chamados">Cancelar</a>
            </div>
          </form>
        }
      </section>
    }
  `,
  styles: [
    `
      .created-summary {
        margin-bottom: 16px;
      }

      .actions-row {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
        margin-top: 8px;
      }

      .selected-files {
        list-style: none;
        padding: 0;
        margin: 8px 0 0;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .selected-file-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 8px 12px;
        background: var(--color-surface-muted);
        border: 1px solid var(--color-border-subtle);
        border-radius: var(--radius-md);
        font-size: 13px;
      }

      .file-errors {
        margin-top: 8px;
        margin-bottom: 0;
      }

      .error-list {
        margin: 8px 0;
        padding-left: 18px;
      }

      .hint-text {
        margin: 6px 0 0;
      }

      .btn-sm {
        min-height: 28px;
        padding: 4px 10px;
        font-size: 12px;
      }
    `,
  ],
})
export class AbrirChamadoPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly categoriaApi = inject(CategoriaApiService);
  private readonly chamadoApi = inject(ChamadoApiService);
  private readonly anexoApi = inject(AnexoApiService);
  private readonly notificacaoApi = inject(NotificacaoApiService);

  readonly loadingCategorias = signal(false);
  readonly categoriasError = signal<NormalizedHttpError | null>(null);
  readonly categorias = signal<CategoriaResponse[]>([]);

  readonly submitting = signal(false);
  readonly apiError = signal<NormalizedHttpError | null>(null);

  readonly selectedFiles = signal<File[]>([]);
  readonly attachmentErrors = signal<string[]>([]);

  readonly createdChamado = signal<ChamadoDetalheResponse | null>(null);
  readonly uploadedAnexos = signal<AnexoResponse[]>([]);
  readonly failedAnexos = signal<FailedAttachment[]>([]);

  readonly form = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, notBlankValidator, Validators.maxLength(150)]],
    categoriaId: ['', [Validators.required]],
    prioridade: ['' as Prioridade | '', [Validators.required]],
    setor: ['', [Validators.required, notBlankValidator, Validators.maxLength(100)]],
    equipamento: ['', [Validators.maxLength(120)]],
    descricao: ['', [Validators.required, notBlankValidator]],
  });

  ngOnInit(): void {
    this.carregarCategorias();
  }

  carregarCategorias(): void {
    this.loadingCategorias.set(true);
    this.categoriasError.set(null);

    this.categoriaApi
      .listar(true)
      .pipe(finalize(() => this.loadingCategorias.set(false)))
      .subscribe({
        next: (lista) => this.categorias.set(lista),
        error: (err: unknown) => this.categoriasError.set(normalizeHttpError(err)),
      });
  }

  fieldError(
    controlName: 'titulo' | 'categoriaId' | 'prioridade' | 'setor' | 'equipamento' | 'descricao',
    label: string
  ): string | null {
    return getControlErrorMessage(this.form, controlName, label);
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    if (files.length === 0) {
      return;
    }

    const errors: string[] = [];
    const validos: File[] = [...this.selectedFiles()];

    for (const file of files) {
      const check = validateAttachmentFile(file);
      if (!check.valid) {
        if (check.error) {
          errors.push(check.error);
        }
        continue;
      }

      const duplicate = validos.some((f) => f.name === file.name && f.size === file.size);
      if (!duplicate) {
        validos.push(file);
      }
    }

    this.attachmentErrors.set(errors);
    this.selectedFiles.set(validos);
    input.value = '';
  }

  removerArquivo(index: number): void {
    this.selectedFiles.update((list) => list.filter((_, idx) => idx !== index));
  }

  formatSize(bytes: number): string {
    return formatFileSize(bytes);
  }

  resetarParaNovoChamado(): void {
    this.createdChamado.set(null);
    this.uploadedAnexos.set([]);
    this.failedAnexos.set([]);
    this.selectedFiles.set([]);
    this.attachmentErrors.set([]);
    this.apiError.set(null);
    this.form.reset({
      titulo: '',
      categoriaId: '',
      prioridade: '',
      setor: '',
      equipamento: '',
      descricao: '',
    });
  }

  onSubmit(): void {
    this.apiError.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.submitting()) {
      return;
    }

    const raw = this.form.getRawValue();
    const prioridade = raw.prioridade as Prioridade;
    const files = [...this.selectedFiles()];

    this.submitting.set(true);

    this.chamadoApi
      .abrirComoSolicitante({
        titulo: raw.titulo.trim(),
        categoriaId: raw.categoriaId,
        prioridade,
        setor: raw.setor.trim(),
        equipamento: raw.equipamento.trim() || null,
        descricao: raw.descricao.trim(),
      })
      .subscribe({
        next: (chamado) => {
          this.notificacaoApi.atualizarContadorNaoLidas().subscribe({ error: () => undefined });

          if (files.length === 0) {
            this.createdChamado.set(chamado);
            this.submitting.set(false);
            return;
          }

          this.enviarAnexosSequencialmente(chamado, files);
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          const normalized = normalizeHttpError(err);
          if (normalized.fieldErrors.length > 0) {
            applyFieldErrorsToForm(this.form, normalized.fieldErrors);
          }
          this.apiError.set(normalized);
        },
      });
  }

  private enviarAnexosSequencialmente(chamado: ChamadoDetalheResponse, files: File[]): void {
    from(files)
      .pipe(
        concatMap((file) =>
          this.anexoApi.upload(chamado.id, file).pipe(
            catchError((err: unknown) => {
              const normalized = normalizeHttpError(err);
              return of({ failed: true as const, fileName: file.name, message: normalized.message });
            })
          )
        ),
        toArray(),
        finalize(() => this.submitting.set(false))
      )
      .subscribe({
        next: (results) => {
          const ok: AnexoResponse[] = [];
          const falhas: FailedAttachment[] = [];

          for (const item of results) {
            if ('failed' in item && item.failed) {
              falhas.push({ fileName: item.fileName, message: item.message });
            } else {
              ok.push(item as AnexoResponse);
            }
          }

          this.uploadedAnexos.set(ok);
          this.failedAnexos.set(falhas);
          this.createdChamado.set(chamado);
        },
      });
  }
}
