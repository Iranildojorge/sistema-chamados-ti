export interface CategoriaResponse {
  id: string;
  nome: string;
  ativa: boolean;
  equipeResponsavelId: string | null;
  equipeResponsavelNome: string | null;
  criadoEm: string;
  atualizadoEm: string;
}
