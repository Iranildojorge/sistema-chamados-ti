import { Component, OnChanges, OnInit, SimpleChanges, computed, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { CategoriaResponse } from '../../core/models/categoria.model';
import { ChamadoDetalheResponse } from '../../core/models/chamado.model';
import { NormalizedHttpError, Prioridade } from '../../core/models/common.model';
import { EquipeResponse } from '../../core/models/equipe.model';
import { CategoriaApiService } from '../../core/services/categoria-api.service';
import { ChamadoApiService } from '../../core/services/chamado-api.service';
import { EquipeApiService } from '../../core/services/equipe-api.service';
import { ErrorBannerComponent } from '../../shared/components/error-banner.component';
import {
  applyFieldErrorsToForm,
  getControlErrorMessage,
  normalizeHttpError,
  notBlankValidator,
} from '../../shared/utils/form-error-mapper';

@Component({
  selector: 'app-encaminhar-editar-chamado',
  standalone: true,
  imports: [ReactiveFormsModule, ErrorBannerComponent],
  template: `
    <section class="card section-gap" aria-labelledby="triagem-heading">
      <div class="triagem-head">
        <div>
          <h3 id="triagem-heading">Triagem do Atendente (Editar &amp; Encaminhar)</h3>
          <p class="page-subtitle">
            Disponível exclusivamente enquanto o chamado estiver com status <strong>ABERTO</strong>.
          </p>
        </div>
        <div class="mode-tabs">
          <button
            type="button"
            class="btn btn-sm"
            [class.btn-primary]="activeTab() === 'editar'"
            [class.btn-secondary]="activeTab() !== 'editar'"
            (click)="activeTab.set('editar')"
          >
            Editar Dados
          </button>
          <button
            type="button"
            class="btn btn-sm"
            [class.btn-primary]="activeTab() === 'encaminhar'"
            [class.btn-secondary]="activeTab() !== 'encaminhar'"
            (click)="activeTab.set('encaminhar')"
          >
            Classificar e Encaminhar
          </button>
        </div>
      </div>

      @if (!isAberto()) {
        <div class="alert alert-warn" role="status">
          Edição e encaminhamento bloqueados: o chamado está atualmente em
          <strong>{{ chamado().status }}</strong> (permitido somente em ABERTO).
        </div>
      }

      @if (successMsg()) {
        <div class="alert alert-success" role="status">{{ successMsg() }}</div>
      }

      <app-error-banner [error]="apiError()" />

      @if (activeTab() === 'editar') {
        <form [formGroup]="editarForm" (ngSubmit)="salvarEdicao()" novalidate>
          <div class="form-field">
            <label class="form-label" for="edit-titulo">Título *</label>
            <input
              id="edit-titulo"
              type="text"
              class="form-control"
              formControlName="titulo"
              maxlength="150"
              [class.is-invalid]="!!editError('titulo', 'Título')"
            />
            @if (editError('titulo', 'Título'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>

          <div class="form-grid-2">
            <div class="form-field">
              <label class="form-label" for="edit-categoria">Categoria *</label>
              <select id="edit-categoria" class="form-control" formControlName="categoriaId">
                @for (cat of categorias(); track cat.id) {
                  <option [value]="cat.id">{{ cat.nome }}</option>
                }
              </select>
            </div>

            <div class="form-field">
              <label class="form-label" for="edit-prioridade">Prioridade *</label>
              <select id="edit-prioridade" class="form-control" formControlName="prioridade">
                <option value="BAIXA">BAIXA</option>
                <option value="MEDIA">MEDIA</option>
                <option value="ALTA">ALTA</option>
              </select>
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-field">
              <label class="form-label" for="edit-setor">Setor *</label>
              <input
                id="edit-setor"
                type="text"
                class="form-control"
                formControlName="setor"
                maxlength="100"
                [class.is-invalid]="!!editError('setor', 'Setor')"
              />
              @if (editError('setor', 'Setor'); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>

            <div class="form-field">
              <label class="form-label" for="edit-equipamento">Equipamento</label>
              <input
                id="edit-equipamento"
                type="text"
                class="form-control"
                formControlName="equipamento"
                maxlength="120"
              />
            </div>
          </div>

          <div class="form-field">
            <label class="form-label" for="edit-descricao">Descrição *</label>
            <textarea
              id="edit-descricao"
              rows="3"
              class="form-control"
              formControlName="descricao"
              [class.is-invalid]="!!editError('descricao', 'Descrição')"
            ></textarea>
            @if (editError('descricao', 'Descrição'); as msg) {
              <span class="field-error">{{ msg }}</span>
            }
          </div>

          <button
            type="submit"
            class="btn btn-primary"
            [disabled]="!isAberto() || busy()"
          >
            {{ busy() ? 'Salvando...' : 'Salvar Alterações' }}
          </button>
        </form>
      } @else {
        <form [formGroup]="encaminharForm" (ngSubmit)="salvarEncaminhamento()" novalidate>
          <div class="form-grid-2">
            <div class="form-field">
              <label class="form-label" for="enc-categoria">Categoria *</label>
              <select
                id="enc-categoria"
                class="form-control"
                formControlName="categoriaId"
                [class.is-invalid]="!!encaminharError('categoriaId', 'Categoria')"
              >
                <option value="">Selecione a categoria</option>
                @for (cat of categorias(); track cat.id) {
                  <option [value]="cat.id">
                    {{ cat.nome }}@if (cat.equipeResponsavelNome) { ({{ cat.equipeResponsavelNome }})}
                  </option>
                }
              </select>
              @if (encaminharError('categoriaId', 'Categoria'); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>

            <div class="form-field">
              <label class="form-label" for="enc-prioridade">Prioridade *</label>
              <select
                id="enc-prioridade"
                class="form-control"
                formControlName="prioridade"
                [class.is-invalid]="!!encaminharError('prioridade', 'Prioridade')"
              >
                <option value="BAIXA">BAIXA</option>
                <option value="MEDIA">MEDIA</option>
                <option value="ALTA">ALTA</option>
              </select>
            </div>
          </div>

          <div class="form-field">
            <label class="form-label" for="enc-equipe">
              Equipe de destino (opcional — se omitida, usa a equipe padrão da categoria)
            </label>
            <select id="enc-equipe" class="form-control" formControlName="equipeId">
              <option value="">Usar equipe padrão da categoria</option>
              @for (eq of equipes(); track eq.id) {
                <option [value]="eq.id">{{ eq.nome }} ({{ eq.setor }})</option>
              }
            </select>
          </div>

          <div class="form-field">
            <label class="form-label" for="enc-obs">Observação do encaminhamento (opcional)</label>
            <textarea
              id="enc-obs"
              rows="2"
              class="form-control"
              formControlName="observacao"
              placeholder="Notas de triagem para a equipe técnica"
            ></textarea>
          </div>

          <button
            type="submit"
            class="btn btn-primary"
            [disabled]="!isAberto() || busy()"
          >
            {{ busy() ? 'Encaminhando...' : 'Classificar e Encaminhar' }}
          </button>
        </form>
      }
    </section>
  `,
  styles: [
    `
      .section-gap {
        margin-bottom: 16px;
      }

      .triagem-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 14px;
      }

      .triagem-head h3 {
        margin-bottom: 4px;
      }

      .mode-tabs {
        display: flex;
        gap: 8px;
      }

      .btn-sm {
        min-height: 30px;
        padding: 4px 10px;
        font-size: 12px;
      }
    `,
  ],
})
export class EncaminharEditarChamadoComponent implements OnInit, OnChanges {
  private readonly fb = inject(FormBuilder);
  private readonly chamadoApi = inject(ChamadoApiService);
  private readonly categoriaApi = inject(CategoriaApiService);
  private readonly equipeApi = inject(EquipeApiService);

  readonly chamado = input.required<ChamadoDetalheResponse>();
  readonly initialTab = input<'editar' | 'encaminhar'>('encaminhar');

  readonly chamadoAtualizado = output<ChamadoDetalheResponse>();
  readonly conflitoDetectado = output<void>();

  readonly activeTab = signal<'editar' | 'encaminhar'>('encaminhar');
  readonly categorias = signal<CategoriaResponse[]>([]);
  readonly equipes = signal<EquipeResponse[]>([]);
  readonly busy = signal(false);
  readonly apiError = signal<NormalizedHttpError | null>(null);
  readonly successMsg = signal<string>('');

  readonly isAberto = computed(() => this.chamado().status === 'ABERTO');

  readonly editarForm = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, notBlankValidator, Validators.maxLength(150)]],
    categoriaId: ['', [Validators.required]],
    prioridade: ['MEDIA' as Prioridade, [Validators.required]],
    setor: ['', [Validators.required, notBlankValidator, Validators.maxLength(100)]],
    equipamento: ['', [Validators.maxLength(120)]],
    descricao: ['', [Validators.required, notBlankValidator]],
  });

  readonly encaminharForm = this.fb.nonNullable.group({
    categoriaId: ['', [Validators.required]],
    prioridade: ['MEDIA' as Prioridade, [Validators.required]],
    equipeId: [''],
    observacao: [''],
  });

  ngOnInit(): void {
    this.activeTab.set(this.initialTab());
    this.categoriaApi.listar(true).subscribe({
      next: (list) => this.categorias.set(list),
      error: () => undefined,
    });
    this.equipeApi.listar(true).subscribe({
      next: (list) => this.equipes.set(list),
      error: () => undefined,
    });
    this.sincronizarFormularios();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['initialTab']) {
      this.activeTab.set(this.initialTab());
    }
    if (changes['chamado']) {
      this.sincronizarFormularios();
    }
  }

  editError(
    controlName: 'titulo' | 'setor' | 'descricao',
    label: string
  ): string | null {
    return getControlErrorMessage(this.editarForm, controlName, label);
  }

  encaminharError(controlName: 'categoriaId' | 'prioridade', label: string): string | null {
    return getControlErrorMessage(this.encaminharForm, controlName, label);
  }

  salvarEdicao(): void {
    if (!this.isAberto() || this.busy()) {
      return;
    }
    this.apiError.set(null);
    this.successMsg.set('');

    if (this.editarForm.invalid) {
      this.editarForm.markAllAsTouched();
      return;
    }

    const raw = this.editarForm.getRawValue();
    this.busy.set(true);

    this.chamadoApi
      .atualizarEnquantoAberto(this.chamado().id, {
        titulo: raw.titulo.trim(),
        categoriaId: raw.categoriaId,
        prioridade: raw.prioridade,
        setor: raw.setor.trim(),
        equipamento: raw.equipamento.trim(),
        descricao: raw.descricao.trim(),
      })
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: (updated) => {
          this.successMsg.set('Dados do chamado atualizados com sucesso.');
          this.chamadoAtualizado.emit(updated);
        },
        error: (err: unknown) => {
          const normalized = normalizeHttpError(err);
          if (normalized.fieldErrors.length > 0) {
            applyFieldErrorsToForm(this.editarForm, normalized.fieldErrors);
          }
          this.apiError.set(normalized);
          if (normalized.isConflict) {
            this.conflitoDetectado.emit();
          }
        },
      });
  }

  salvarEncaminhamento(): void {
    if (!this.isAberto() || this.busy()) {
      return;
    }
    this.apiError.set(null);
    this.successMsg.set('');

    if (this.encaminharForm.invalid) {
      this.encaminharForm.markAllAsTouched();
      return;
    }

    const raw = this.encaminharForm.getRawValue();
    this.busy.set(true);

    this.chamadoApi
      .encaminhar(this.chamado().id, {
        categoriaId: raw.categoriaId,
        prioridade: raw.prioridade,
        equipeId: raw.equipeId || null,
        observacao: raw.observacao.trim() || null,
      })
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: (updated) => {
          this.successMsg.set('Chamado classificado e encaminhado com sucesso.');
          this.encaminharForm.controls.observacao.setValue('');
          this.chamadoAtualizado.emit(updated);
        },
        error: (err: unknown) => {
          const normalized = normalizeHttpError(err);
          if (normalized.fieldErrors.length > 0) {
            applyFieldErrorsToForm(this.encaminharForm, normalized.fieldErrors);
          }
          this.apiError.set(normalized);
          if (normalized.isConflict) {
            this.conflitoDetectado.emit();
          }
        },
      });
  }

  private sincronizarFormularios(): void {
    const item = this.chamado();
    this.editarForm.patchValue({
      titulo: item.titulo,
      categoriaId: item.categoriaId,
      prioridade: item.prioridade,
      setor: item.setor,
      equipamento: item.equipamento ?? '',
      descricao: item.descricao,
    });
    this.encaminharForm.patchValue({
      categoriaId: item.categoriaId,
      prioridade: item.prioridade,
      equipeId: item.equipeId ?? '',
    });

    if (item.status !== 'ABERTO') {
      this.editarForm.disable({ emitEvent: false });
      this.encaminharForm.disable({ emitEvent: false });
    } else {
      this.editarForm.enable({ emitEvent: false });
      this.encaminharForm.enable({ emitEvent: false });
    }
  }
}
