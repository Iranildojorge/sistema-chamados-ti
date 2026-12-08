import { Component, computed, input } from '@angular/core';
import { Prioridade } from '../../core/models/common.model';

const PRIORIDADE_META: Record<Prioridade, { label: string; cssClass: string }> = {
  BAIXA: { label: 'BAIXA', cssClass: 'badge badge-neutral' },
  MEDIA: { label: 'MEDIA', cssClass: 'badge badge-info' },
  ALTA: { label: 'ALTA', cssClass: 'badge badge-warn' },
};

@Component({
  selector: 'app-prioridade-badge',
  standalone: true,
  template: `<span [class]="meta().cssClass">{{ meta().label }}</span>`,
})
export class PrioridadeBadgeComponent {
  readonly prioridade = input.required<Prioridade>();
  readonly meta = computed(() => PRIORIDADE_META[this.prioridade()]);
}
