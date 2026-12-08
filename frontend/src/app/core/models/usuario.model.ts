import { Papel } from './common.model';

export interface UsuarioResponse {
  id: string;
  nome: string;
  matricula: string;
  email: string;
  papel: Papel;
  ativo: boolean;
  setor: string | null;
  contato: string | null;
  especialidade: string | null;
  equipeId: string | null;
  equipeNome: string | null;
  ramal: string | null;
  criadoEm: string;
  atualizadoEm: string;
}
