import { Papel } from './common.model';

export type { CategoriaResponse } from './categoria.model';
export type { EquipeResponse } from './equipe.model';
export type { UsuarioResponse } from './usuario.model';

export interface CriarUsuarioRequest {
  nome: string;
  matricula: string;
  email: string;
  senha: string;
  papel: Papel;
  setor?: string | null;
  contato?: string | null;
  especialidade?: string | null;
  equipeId?: string | null;
  ramal?: string | null;
}

export interface AtualizarUsuarioRequest {
  nome?: string | null;
  email?: string | null;
  setor?: string | null;
  contato?: string | null;
  especialidade?: string | null;
  equipeId?: string | null;
  ramal?: string | null;
}

export interface AtualizarStatusRequest {
  ativo: boolean;
}

export interface EquipeRequest {
  nome: string;
  setor: string;
}

export interface CategoriaRequest {
  nome: string;
  equipeResponsavelId?: string | null;
}

export interface UsuarioFiltros {
  papel?: Papel | null;
  termo?: string | null;
  ativo?: boolean | null;
  page?: number;
  size?: number;
}
