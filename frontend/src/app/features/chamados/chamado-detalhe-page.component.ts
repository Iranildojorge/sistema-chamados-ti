import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { AnexoResponse } from '../../core/models/anexo.model';
import { ChamadoDetalheResponse, HistoricoChamadoResponse } from '../../core/models/chamado.model';
import { AcaoHistorico, NormalizedHttpError } from '../../core/models/common.model';
import { AnexoApiService } from '../../core/services/anexo-api.service';
import { ChamadoApiService } from '../../core/services/chamado-api.service';
import { NotificacaoApiService } from '../../core/services/notificacao-api.service';
import { ErrorBannerComponent } from '../../shared/components/error-banner.component';
import { LoadingStateComponent } from '../../shared/components/loading-state.component';
import { PrioridadeBadgeComponent } from '../../shared/components/prioridade-badge.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { EncaminharEditarChamadoComponent } from '../operacao/encaminhar-editar-chamado.component';
import { formatFileSize, validateAttachmentFile } from '../../shared/utils/file-validator';
import {
  applyFieldErrorsToForm,
  getControlErrorMessage,
  normalizeHttpError,
  notBlankValidator,
} from '../../shared/utils/form-error-mapper';

const ACAO_LABELS: Record<AcaoHistorico, string> = {
  ABERTURA: 'Abertura',
  ATUALIZACAO_DADOS: 'Atualização de Dados',
  ENCAMINHAMENTO: 'Encaminhamento',
  ASSUNCAO: 'Assunção',
  REGISTRO_SOLUCAO: 'Registro de Solução',
  CONFIRMACAO_RESOLUCAO: 'Confirmação de Resolução',
  REABERTURA: 'Reabertura',
  ANEXO_ADICIONADO: 'Anexo Adicionado',
};

@Component({
  selector: 'app-chamado-detalhe-page',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    ErrorBannerComponent,
    LoadingStateComponent,
    StatusBadgeComponent,
    PrioridadeBadgeComponent,
    EncaminharEditarChamadoComponent,
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Detalhes do Chamado</h1>
        <p class="page-subtitle">Acompanhamento completo, anexos e linha do tempo de atendimento</p>
      </div>
      <a class="btn btn-secondary" [routerLink]="auth.getHomeRoute()">Voltar</a>
    </div>

    @if (loading()) {
      <section class="card">
        <app-loading-state message="Carregando detalhes do chamado..." />
      </section>
    } @else if (loadError(); as err) {
      <section class="card">
        <app-error-banner [error]="err" />
        <a class="btn btn-primary" [routerLink]="auth.getHomeRoute()">Voltar para minha página inicial</a>
      </section>
    } @else if (chamado(); as item) {
      @if (feedbackMessage(); as feedback) {
        <div class="alert alert-success" role="status">{{ feedback }}</div>
      }

      <app-error-banner [error]="actionError()" />

      <section class="card section-gap">
        <div class="detail-top">
          <div>
            <span class="protocolo-code">{{ item.protocolo }}</span>
            <h2 class="detail-title">{{ item.titulo }}</h2>
          </div>
          <div class="detail-badges">
            <app-prioridade-badge [prioridade]="item.prioridade" />
            <app-status-badge [status]="item.status" />
          </div>
        </div>

        <div class="meta-grid">
          <div><span class="meta-label">Solicitante</span><strong>{{ item.solicitanteNome }}</strong></div>
          <div><span class="meta-label">Setor</span><strong>{{ item.setor }}</strong></div>
          <div><span class="meta-label">Categoria</span><strong>{{ item.categoriaNome }}</strong></div>
          <div>
            <span class="meta-label">Equipe</span>
            <strong>{{ item.equipeNome || 'Não definida' }}</strong>
          </div>
          <div>
            <span class="meta-label">Técnico Responsável</span>
            <strong>{{ item.tecnicoNome || 'Aguardando atribuição' }}</strong>
          </div>
          <div>
            <span class="meta-label">Atendente</span>
            <strong>{{ item.atendenteNome || 'Abertura direta' }}</strong>
          </div>
          <div>
            <span class="meta-label">Equipamento</span>
            <strong>{{ item.equipamento || 'Não informado' }}</strong>
          </div>
          <div>
            <span class="meta-label">Data de Abertura</span>
            <strong>{{ item.dataAbertura | date: 'dd/MM/yyyy HH:mm' }}</strong>
          </div>
          @if (item.dataEncerramento) {
            <div>
              <span class="meta-label">Data de Encerramento</span>
              <strong>{{ item.dataEncerramento | date: 'dd/MM/yyyy HH:mm' }}</strong>
            </div>
          }
        </div>

        <div class="desc-block">
          <h3>Descrição do Problema</h3>
          <p class="pre-wrap">{{ item.descricao }}</p>
        </div>

        @if (item.diagnostico || item.solucao) {
          <div class="solution-block">
            <h3>Diagnóstico e Solução</h3>
            @if (item.diagnostico) {
              <p><strong>Diagnóstico:</strong> <span class="pre-wrap">{{ item.diagnostico }}</span></p>
            }
            @if (item.solucao) {
              <p><strong>Solução aplicada:</strong> <span class="pre-wrap">{{ item.solucao }}</span></p>
            }
          </div>
        }
      </section>

      @if (podeAvaliarSolucao()) {
        <section class="card section-gap eval-card" aria-labelledby="avaliar-heading">
          <h3 id="avaliar-heading">Avaliação da Solução (Aguardando sua Confirmação)</h3>
          <p class="page-subtitle">
            O técnico registrou a solução acima. Confirme o encerramento ou reabra o chamado informando o motivo.
          </p>

          <div class="eval-grid">
            <form [formGroup]="confirmarForm" (ngSubmit)="confirmarSolucao()" class="eval-box">
              <h4>Confirmar Resolvido</h4>
              <div class="form-field">
                <label class="form-label" for="obs-confirmacao">Observação (opcional)</label>
                <textarea
                  id="obs-confirmacao"
                  rows="2"
                  class="form-control"
                  formControlName="observacao"
                  placeholder="Comentário opcional sobre o atendimento"
                ></textarea>
              </div>
              <button type="submit" class="btn btn-primary" [disabled]="actionBusy()">
                {{ actionBusy() ? 'Processando...' : 'Confirmar Resolvido' }}
              </button>
            </form>

            <form [formGroup]="reabrirForm" (ngSubmit)="reabrirChamado()" class="eval-box" novalidate>
              <h4>Reabrir Chamado</h4>
              <div class="form-field">
                <label class="form-label" for="motivo-reabertura">Motivo da reabertura *</label>
                <textarea
                  id="motivo-reabertura"
                  rows="2"
                  class="form-control"
                  formControlName="motivo"
                  [class.is-invalid]="!!reabrirMotivoError()"
                  placeholder="Descreva por que o problema persiste"
                ></textarea>
                @if (reabrirMotivoError(); as msg) {
                  <span class="field-error">{{ msg }}</span>
                }
              </div>
              <button type="submit" class="btn btn-danger" [disabled]="actionBusy()">
                {{ actionBusy() ? 'Processando...' : 'Reabrir Chamado' }}
              </button>
            </form>
          </div>
        </section>
      }

      @if (podeAssumirComoTecnico()) {
        <section class="card section-gap">
          <h3>Atendimento Técnico</h3>
          <p class="page-subtitle">Este chamado está disponível na fila para assunção imediata.</p>
          <button
            type="button"
            class="btn btn-primary"
            [disabled]="actionBusy()"
            (click)="assumirComoTecnico()"
          >
            {{ actionBusy() ? 'Assumindo...' : 'Assumir Chamado' }}
          </button>
        </section>
      }

      @if (podeRegistrarSolucao()) {
        <section class="card section-gap" aria-labelledby="solucao-heading">
          <h3 id="solucao-heading">Registrar Diagnóstico e Solução</h3>
          <p class="page-subtitle">
            Ao salvar, o chamado passará para <strong>AGUARDANDO CONFIRMAÇÃO</strong> do solicitante.
          </p>

          <form [formGroup]="solucaoForm" (ngSubmit)="registrarSolucao()" novalidate>
            <div class="form-field">
              <label class="form-label" for="diagnostico-input">Diagnóstico técnico (opcional)</label>
              <textarea
                id="diagnostico-input"
                rows="2"
                class="form-control"
                formControlName="diagnostico"
                placeholder="Causa raiz identificada"
              ></textarea>
            </div>

            <div class="form-field">
              <label class="form-label" for="solucao-input">Descrição da solução *</label>
              <textarea
                id="solucao-input"
                rows="3"
                class="form-control"
                formControlName="solucao"
                [class.is-invalid]="!!solucaoError()"
                placeholder="Descreva os procedimentos realizados para resolver o chamado"
              ></textarea>
              @if (solucaoError(); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>

            <button type="submit" class="btn btn-primary" [disabled]="actionBusy()">
              {{ actionBusy() ? 'Registrando...' : 'Registrar Solução' }}
            </button>
          </form>
        </section>
      }

      @if (auth.currentRole() === 'ATENDENTE') {
        <app-encaminhar-editar-chamado
          [chamado]="item"
          [initialTab]="atendenteInitialTab()"
          (chamadoAtualizado)="onChamadoAtualizadoPorAtendente($event)"
          (conflitoDetectado)="recarregarChamadoAposConflito(item.id)"
        />
      }

      <div class="two-col">
        <section class="card">
          <div class="section-head">
            <h3>Anexos ({{ anexos().length }})</h3>
          </div>

          @if (anexoError()) {
            <div class="alert alert-error" role="alert">{{ anexoError() }}</div>
          }

          @if (anexos().length === 0) {
            <p class="muted-text">Nenhum anexo enviado para este chamado.</p>
          } @else {
            <ul class="anexo-list">
              @for (anexo of anexos(); track anexo.id) {
                <li class="anexo-item">
                  <div>
                    <div class="anexo-name">{{ anexo.nomeArquivo }}</div>
                    <div class="anexo-meta">
                      {{ formatSize(anexo.tamanhoBytes) }} · {{ anexo.enviadoPorNome }} ·
                      {{ anexo.dataEnvio | date: 'dd/MM/yyyy HH:mm' }}
                    </div>
                  </div>
                  <button
                    type="button"
                    class="btn btn-secondary btn-sm"
                    [disabled]="downloadingId() === anexo.id"
                    (click)="baixarAnexo(anexo)"
                  >
                    {{ downloadingId() === anexo.id ? 'Baixando...' : 'Baixar' }}
                  </button>
                </li>
              }
            </ul>
          }

          @if (podeEnviarAnexo()) {
            <div class="upload-box">
              <label class="form-label" for="novo-anexo">
                Adicionar novo anexo (PNG, JPG, JPEG, PDF ou TXT até 5 MB)
              </label>
              <input
                id="novo-anexo"
                type="file"
                class="form-control"
                accept=".png,.jpg,.jpeg,.pdf,.txt"
                [disabled]="uploadingAnexo()"
                (change)="onUploadAnexo($event)"
              />
            </div>
          }
        </section>

        <section class="card">
          <h3>Histórico Cronológico</h3>
          @if (historico().length === 0) {
            <p class="muted-text">Nenhum registro no histórico.</p>
          } @else {
            <ol class="timeline">
              @for (h of historico(); track h.id) {
                <li class="timeline-item">
                  <div class="timeline-head">
                    <strong>{{ formatAcao(h.acao) }}</strong>
                    <span class="anexo-meta">{{ h.dataHora | date: 'dd/MM/yyyy HH:mm' }}</span>
                  </div>
                  <div class="anexo-meta">
                    Por {{ h.autorNome }}
                    @if (h.statusAnterior) {
                      <span>· {{ h.statusAnterior }} → {{ h.statusNovo }}</span>
                    } @else {
                      <span>· Status: {{ h.statusNovo }}</span>
                    }
                  </div>
                  @if (h.observacao) {
                    <p class="timeline-obs">{{ h.observacao }}</p>
                  }
                </li>
              }
            </ol>
          }
        </section>
      </div>
    }
  `,
  styles: [
    `
      .section-gap {
        margin-bottom: 16px;
      }

      .detail-top {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 16px;
      }

      .detail-title {
        margin: 4px 0 0;
        font-size: 19px;
      }

      .detail-badges {
        display: flex;
        gap: 8px;
        align-items: center;
      }

      .meta-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
        gap: 12px;
        padding: 14px;
        background: var(--color-surface-muted);
        border-radius: var(--radius-md);
        margin-bottom: 16px;
      }

      .meta-label {
        display: block;
        font-size: 11px;
        text-transform: uppercase;
        color: var(--color-text-subtle);
      }

      .desc-block h3,
      .solution-block h3 {
        font-size: 15px;
        margin-bottom: 6px;
      }

      .solution-block {
        margin-top: 14px;
        padding: 14px;
        border-radius: var(--radius-md);
        background: var(--color-info-bg);
        color: var(--color-text);
      }

      .pre-wrap {
        white-space: pre-wrap;
        margin: 0;
      }

      .eval-card {
        border-color: #fed7aa;
      }

      .eval-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
        gap: 16px;
        margin-top: 14px;
      }

      .eval-box {
        padding: 14px;
        border: 1px solid var(--color-border-subtle);
        border-radius: var(--radius-md);
        background: var(--color-bg);
      }

      .eval-box h4 {
        margin-bottom: 10px;
        font-size: 14px;
      }

      .two-col {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
        gap: 16px;
      }

      .anexo-list,
      .timeline {
        list-style: none;
        padding: 0;
        margin: 12px 0 0;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .anexo-item,
      .timeline-item {
        padding: 10px 12px;
        border: 1px solid var(--color-border-subtle);
        border-radius: var(--radius-md);
      }

      .anexo-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
      }

      .anexo-name {
        font-weight: 600;
        font-size: 13px;
      }

      .anexo-meta,
      .muted-text {
        font-size: 12px;
        color: var(--color-text-muted);
      }

      .timeline-head {
        display: flex;
        justify-content: space-between;
        gap: 8px;
      }

      .timeline-obs {
        margin: 6px 0 0;
        font-size: 13px;
      }

      .upload-box {
        margin-top: 16px;
        padding-top: 12px;
        border-top: 1px solid var(--color-border-subtle);
      }

      .btn-sm {
        min-height: 30px;
        padding: 4px 10px;
        font-size: 12px;
      }
    `,
  ],
})
export class ChamadoDetalhePageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);
  private readonly chamadoApi = inject(ChamadoApiService);
  private readonly anexoApi = inject(AnexoApiService);
  private readonly notificacaoApi = inject(NotificacaoApiService);

  readonly loading = signal(false);
  readonly loadError = signal<NormalizedHttpError | null>(null);
  readonly chamado = signal<ChamadoDetalheResponse | null>(null);
  readonly historico = signal<HistoricoChamadoResponse[]>([]);
  readonly anexos = signal<AnexoResponse[]>([]);

  readonly actionBusy = signal(false);
  readonly actionError = signal<NormalizedHttpError | null>(null);
  readonly feedbackMessage = signal<string>('');

  readonly uploadingAnexo = signal(false);
  readonly downloadingId = signal<string | null>(null);
  readonly anexoError = signal<string>('');

  readonly confirmarForm = this.fb.nonNullable.group({
    observacao: [''],
  });

  readonly reabrirForm = this.fb.nonNullable.group({
    motivo: ['', [Validators.required, notBlankValidator]],
  });

  readonly solucaoForm = this.fb.nonNullable.group({
    diagnostico: [''],
    solucao: ['', [Validators.required, notBlankValidator]],
  });

  readonly atendenteInitialTab = signal<'editar' | 'encaminhar'>('encaminhar');

  readonly podeAvaliarSolucao = computed(() => {
    const item = this.chamado();
    const user = this.auth.currentUser();
    return Boolean(
      item &&
        user &&
        this.auth.currentRole() === 'SOLICITANTE' &&
        item.solicitanteId === user.usuarioId &&
        item.status === 'AGUARDANDO_CONFIRMACAO'
    );
  });

  readonly podeAssumirComoTecnico = computed(() => {
    const item = this.chamado();
    return Boolean(
      item &&
        this.auth.currentRole() === 'TECNICO' &&
        !item.tecnicoId &&
        (item.status === 'ABERTO' || item.status === 'REABERTO')
    );
  });

  readonly podeRegistrarSolucao = computed(() => {
    const item = this.chamado();
    const user = this.auth.currentUser();
    return Boolean(
      item &&
        user &&
        this.auth.currentRole() === 'TECNICO' &&
        item.tecnicoId === user.usuarioId &&
        item.status === 'EM_ATENDIMENTO'
    );
  });

  readonly podeEnviarAnexo = computed(() => {
    const item = this.chamado();
    const user = this.auth.currentUser();
    const role = this.auth.currentRole();
    if (!item || !user || !role || item.status === 'CONCLUIDO') {
      return false;
    }
    if (role === 'ADMIN') {
      return true;
    }
    if (role === 'SOLICITANTE') {
      return item.solicitanteId === user.usuarioId;
    }
    if (role === 'ATENDENTE') {
      return item.status === 'ABERTO';
    }
    if (role === 'TECNICO') {
      return item.status === 'EM_ATENDIMENTO' && item.tecnicoId === user.usuarioId;
    }
    return false;
  });

  ngOnInit(): void {
    this.route.queryParamMap?.subscribe((query) => {
      const acao = query.get('acao');
      if (acao === 'editar' || acao === 'encaminhar') {
        this.atendenteInitialTab.set(acao);
      }
    });
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (id) {
        this.carregarTudo(id);
      }
    });
  }

  reabrirMotivoError(): string | null {
    return getControlErrorMessage(this.reabrirForm, 'motivo', 'Motivo da reabertura');
  }

  solucaoError(): string | null {
    return getControlErrorMessage(this.solucaoForm, 'solucao', 'Descrição da solução');
  }

  formatSize(bytes: number): string {
    return formatFileSize(bytes);
  }

  formatAcao(acao: AcaoHistorico): string {
    return ACAO_LABELS[acao] ?? acao;
  }

  carregarTudo(id: string): void {
    this.loading.set(true);
    this.loadError.set(null);

    forkJoin({
      chamado: this.chamadoApi.buscarPorId(id),
      historico: this.chamadoApi.listarHistorico(id),
      anexos: this.anexoApi.listar(id),
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.chamado.set(res.chamado);
          this.historico.set(res.historico);
          this.anexos.set(res.anexos);
        },
        error: (err: unknown) => this.loadError.set(normalizeHttpError(err)),
      });
  }

  confirmarSolucao(): void {
    const item = this.chamado();
    if (!item || this.actionBusy()) {
      return;
    }

    this.actionError.set(null);
    this.feedbackMessage.set('');
    this.actionBusy.set(true);

    const obs = this.confirmarForm.getRawValue().observacao.trim();

    this.chamadoApi
      .confirmarResolucao(item.id, obs ? { observacao: obs } : {})
      .pipe(finalize(() => this.actionBusy.set(false)))
      .subscribe({
        next: (updated) => {
          this.chamado.set(updated);
          this.confirmarForm.reset({ observacao: '' });
          this.feedbackMessage.set('Solução confirmada! O chamado foi marcado como CONCLUÍDO.');
          this.recarregarHistoricoEAnexos(updated.id);
          this.notificacaoApi.atualizarContadorNaoLidas().subscribe({ error: () => undefined });
        },
        error: (err: unknown) => this.actionError.set(normalizeHttpError(err)),
      });
  }

  reabrirChamado(): void {
    const item = this.chamado();
    this.actionError.set(null);
    this.feedbackMessage.set('');

    if (this.reabrirForm.invalid) {
      this.reabrirForm.markAllAsTouched();
      return;
    }

    if (!item || this.actionBusy()) {
      return;
    }

    this.actionBusy.set(true);
    const motivo = this.reabrirForm.getRawValue().motivo.trim();

    this.chamadoApi
      .reabrir(item.id, { motivo })
      .pipe(finalize(() => this.actionBusy.set(false)))
      .subscribe({
        next: (updated) => {
          this.chamado.set(updated);
          this.reabrirForm.reset({ motivo: '' });
          this.feedbackMessage.set('Chamado reaberto e devolvido para a fila de atendimento.');
          this.recarregarHistoricoEAnexos(updated.id);
          this.notificacaoApi.atualizarContadorNaoLidas().subscribe({ error: () => undefined });
        },
        error: (err: unknown) => {
          const normalized = normalizeHttpError(err);
          if (normalized.fieldErrors.length > 0) {
            applyFieldErrorsToForm(this.reabrirForm, normalized.fieldErrors);
          }
          this.actionError.set(normalized);
        },
      });
  }

  assumirComoTecnico(): void {
    const item = this.chamado();
    if (!item || this.actionBusy()) {
      return;
    }

    this.actionError.set(null);
    this.feedbackMessage.set('');
    this.actionBusy.set(true);

    this.chamadoApi
      .assumir(item.id)
      .pipe(finalize(() => this.actionBusy.set(false)))
      .subscribe({
        next: (updated) => {
          this.chamado.set(updated);
          this.feedbackMessage.set('Chamado assumido com sucesso! Status atualizado para EM ATENDIMENTO.');
          this.recarregarHistoricoEAnexos(updated.id);
          this.notificacaoApi.atualizarContadorNaoLidas().subscribe({ error: () => undefined });
        },
        error: (err: unknown) => {
          const normalized = normalizeHttpError(err);
          this.actionError.set(normalized);
          if (normalized.isConflict) {
            this.recarregarChamadoAposConflito(item.id);
          }
        },
      });
  }

  registrarSolucao(): void {
    const item = this.chamado();
    this.actionError.set(null);
    this.feedbackMessage.set('');

    if (this.solucaoForm.invalid) {
      this.solucaoForm.markAllAsTouched();
      return;
    }

    if (!item || this.actionBusy()) {
      return;
    }

    this.actionBusy.set(true);
    const raw = this.solucaoForm.getRawValue();

    this.chamadoApi
      .registrarSolucao(item.id, {
        diagnostico: raw.diagnostico.trim() || null,
        solucao: raw.solucao.trim(),
      })
      .pipe(finalize(() => this.actionBusy.set(false)))
      .subscribe({
        next: (updated) => {
          this.chamado.set(updated);
          this.solucaoForm.reset({ diagnostico: '', solucao: '' });
          this.feedbackMessage.set(
            'Solução registrada com sucesso! Chamado enviado para confirmação do solicitante.'
          );
          this.recarregarHistoricoEAnexos(updated.id);
          this.notificacaoApi.atualizarContadorNaoLidas().subscribe({ error: () => undefined });
        },
        error: (err: unknown) => {
          const normalized = normalizeHttpError(err);
          if (normalized.fieldErrors.length > 0) {
            applyFieldErrorsToForm(this.solucaoForm, normalized.fieldErrors);
          }
          this.actionError.set(normalized);
          if (normalized.isConflict) {
            this.recarregarChamadoAposConflito(item.id);
          }
        },
      });
  }

  onChamadoAtualizadoPorAtendente(updated: ChamadoDetalheResponse): void {
    this.chamado.set(updated);
    this.recarregarHistoricoEAnexos(updated.id);
    this.notificacaoApi.atualizarContadorNaoLidas().subscribe({ error: () => undefined });
  }

  recarregarChamadoAposConflito(id: string): void {
    this.chamadoApi.buscarPorId(id).subscribe({
      next: (updated) => {
        this.chamado.set(updated);
        this.recarregarHistoricoEAnexos(updated.id);
      },
    });
  }

  onUploadAnexo(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';

    const item = this.chamado();
    if (!file || !item) {
      return;
    }

    this.anexoError.set('');
    const check = validateAttachmentFile(file);
    if (!check.valid) {
      this.anexoError.set(check.error ?? 'Arquivo inválido.');
      return;
    }

    this.uploadingAnexo.set(true);
    this.anexoApi
      .upload(item.id, file)
      .pipe(finalize(() => this.uploadingAnexo.set(false)))
      .subscribe({
        next: () => {
          this.feedbackMessage.set(`Anexo "${file.name}" enviado com sucesso.`);
          this.recarregarHistoricoEAnexos(item.id);
        },
        error: (err: unknown) => {
          const normalized = normalizeHttpError(err);
          this.anexoError.set(normalized.message);
        },
      });
  }

  baixarAnexo(anexo: AnexoResponse): void {
    const item = this.chamado();
    if (!item || this.downloadingId()) {
      return;
    }

    this.anexoError.set('');
    this.downloadingId.set(anexo.id);

    this.anexoApi
      .download(item.id, anexo.id)
      .pipe(finalize(() => this.downloadingId.set(null)))
      .subscribe({
        next: (blob) => {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = anexo.nomeArquivo;
          document.body.appendChild(link);
          link.click();
          link.remove();
          URL.revokeObjectURL(url);
        },
        error: (err: unknown) => {
          this.anexoError.set(normalizeHttpError(err).message);
        },
      });
  }

  private recarregarHistoricoEAnexos(id: string): void {
    forkJoin({
      historico: this.chamadoApi.listarHistorico(id),
      anexos: this.anexoApi.listar(id),
    }).subscribe({
      next: (res) => {
        this.historico.set(res.historico);
        this.anexos.set(res.anexos);
      },
    });
  }
}
