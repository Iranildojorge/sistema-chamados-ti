import { Component, computed, input } from '@angular/core';
import { StatusChamado } from '../../core/models/common.model';

const STATUS_META: Record<StatusChamado, { label: string; cssClass: string }> = {
  ABERTO: { label: 'ABERTO', cssClass: 'badge badge-info' },
  EM_ATENDIMENTO: { label: 'EM ATENDIMENTO', cssClass: 'badge badge-info' },
  AGUARDANDO_CONFIRMACAO: { label: 'AGUARDANDO CONFIRMAÇÃO', cssClass: 'badge badge-warn' },
  REABERTO: { label: 'REABERTO', cssClass: 'badge badge-warn' },
  CONCLUIDO: { label: 'CONCLUÍDO', cssClass: 'badge badge-success' },
};

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `<span [class]="meta().cssClass">{{ meta().label }}</span>`,
})
export class StatusBadgeComponent {
  readonly status = input.required<StatusChamado>();
  readonly meta = computed(() => STATUS_META[this.status()]);
}
