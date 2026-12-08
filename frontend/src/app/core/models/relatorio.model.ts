import { Prioridade } from './common.model';

export interface IndicadoresRelatorioResponse {
  totalChamados: number;
  concluidos: number;
  pendentes: number;
  totalReaberturas: number;
  taxaReaberturaPercentual: number;
  tempoMedioAtendimentoMinutos: number;
  porStatus: Record<string, number>;
  porPrioridade: Record<string, number>;
  porCategoria: Record<string, number>;
  porEquipe: Record<string, number>;
}

export interface RelatorioFiltros {
  dataInicio?: string | null;
  dataFim?: string | null;
  categoriaId?: string | null;
  prioridade?: Prioridade | null;
  setor?: string | null;
  equipeId?: string | null;
}
