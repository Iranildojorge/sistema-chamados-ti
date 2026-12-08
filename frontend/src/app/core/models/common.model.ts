export type Papel = 'SOLICITANTE' | 'TECNICO' | 'ATENDENTE' | 'ADMIN';

export type Prioridade = 'BAIXA' | 'MEDIA' | 'ALTA';

export type StatusChamado =
  | 'ABERTO'
  | 'EM_ATENDIMENTO'
  | 'AGUARDANDO_CONFIRMACAO'
  | 'REABERTO'
  | 'CONCLUIDO';

export type AcaoHistorico =
  | 'ABERTURA'
  | 'ATUALIZACAO_DADOS'
  | 'ENCAMINHAMENTO'
  | 'ASSUNCAO'
  | 'REGISTRO_SOLUCAO'
  | 'CONFIRMACAO_RESOLUCAO'
  | 'REABERTURA'
  | 'ANEXO_ADICIONADO';

export type FormatoRelatorio = 'PDF' | 'CSV';

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface FieldValidationError {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  fieldErrors: FieldValidationError[];
}

export interface NormalizedHttpError {
  status: number;
  message: string;
  fieldErrors: FieldValidationError[];
  isValidation: boolean;
  isUnauthorized: boolean;
  isForbidden: boolean;
  isNotFound: boolean;
  isConflict: boolean;
  raw?: unknown;
}
