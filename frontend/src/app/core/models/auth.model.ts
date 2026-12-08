import { Papel } from './common.model';

export interface LoginRequest {
  login: string;
  senha: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  usuarioId: string;
  nome: string;
  email: string;
  matricula: string;
  papel: Papel;
}

export interface UsuarioAutenticadoResponse {
  id: string;
  nome: string;
  matricula: string;
  email: string;
  papel: Papel;
  ativo: boolean;
}

export interface SessaoUsuario {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  usuarioId: string;
  nome: string;
  email: string;
  matricula: string;
  papel: Papel;
}
