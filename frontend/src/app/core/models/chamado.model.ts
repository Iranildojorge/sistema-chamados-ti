import { AcaoHistorico, Prioridade, StatusChamado } from './common.model';

export interface ChamadoResumoResponse {
  id: string;
  protocolo: string;
  titulo: string;
  setor: string;
  prioridade: Prioridade;
  status: StatusChamado;
  dataAbertura: string;
  solicitanteId: string;
  solicitanteNome: string;
  tecnicoId: string | null;
  tecnicoNome: string | null;
  categoriaId: string;
  categoriaNome: string;
  equipeId: string | null;
  equipeNome: string | null;
}

export interface ChamadoDetalheResponse extends ChamadoResumoResponse {
  descricao: string;
  equipamento: string | null;
  dataEncerramento: string | null;
  diagnostico: string | null;
  solucao: string | null;
  atendenteId: string | null;
  atendenteNome: string | null;
}

export interface AbrirChamadoRequest {
  titulo: string;
  descricao: string;
  equipamento?: string | null;
  setor: string;
  categoriaId: string;
  prioridade: Prioridade;
}

export interface AbrirChamadoAtendenteRequest {
  solicitanteId?: string | null;
  matriculaSolicitante?: string | null;
  titulo: string;
  descricao: string;
  equipamento?: string | null;
  setor: string;
  categoriaId: string;
  prioridade: Prioridade;
}

export interface AtualizarChamadoRequest {
  titulo?: string | null;
  descricao?: string | null;
  equipamento?: string | null;
  setor?: string | null;
  categoriaId?: string | null;
  prioridade?: Prioridade | null;
}

export interface EncaminharChamadoRequest {
  categoriaId: string;
  prioridade: Prioridade;
  equipeId?: string | null;
  observacao?: string | null;
}

export interface RegistrarSolucaoRequest {
  diagnostico?: string | null;
  solucao: string;
}

export interface FilaChamadoFiltros {
  prioridade?: Prioridade | null;
  categoriaId?: string | null;
  setor?: string | null;
  equipeId?: string | null;
  page?: number;
  size?: number;
}

export interface ConfirmarResolucaoRequest {
  observacao?: string | null;
}

export interface ReabrirChamadoRequest {
  motivo: string;
}

export interface HistoricoChamadoResponse {
  id: string;
  chamadoId: string;
  autorId: string;
  autorNome: string;
  dataHora: string;
  acao: AcaoHistorico;
  statusAnterior: StatusChamado | null;
  statusNovo: StatusChamado;
  observacao: string | null;
}

export interface ChamadoFiltros {
  status?: StatusChamado | null;
  prioridade?: Prioridade | null;
  setor?: string | null;
  categoriaId?: string | null;
  tecnicoId?: string | null;
  equipeId?: string | null;
  dataInicio?: string | null;
  dataFim?: string | null;
  protocolo?: string | null;
  termo?: string | null;
  page?: number;
  size?: number;
  sort?: string;
}
