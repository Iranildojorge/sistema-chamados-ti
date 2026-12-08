import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AtualizarStatusRequest,
  AtualizarUsuarioRequest,
  CategoriaRequest,
  CategoriaResponse,
  CriarUsuarioRequest,
  EquipeRequest,
  EquipeResponse,
  UsuarioFiltros,
  UsuarioResponse,
} from '../models/admin.model';
import { PageResponse } from '../models/common.model';

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);

  // Categorias
  listarCategorias(apenasAtivas = false): Observable<CategoriaResponse[]> {
    const params = new HttpParams().set('apenasAtivas', String(apenasAtivas));
    return this.http.get<CategoriaResponse[]>('/api/categorias', { params });
  }

  criarCategoria(payload: CategoriaRequest): Observable<CategoriaResponse> {
    return this.http.post<CategoriaResponse>('/api/categorias', payload);
  }

  atualizarCategoria(id: string, payload: CategoriaRequest): Observable<CategoriaResponse> {
    return this.http.put<CategoriaResponse>(`/api/categorias/${encodeURIComponent(id)}`, payload);
  }

  ativarCategoria(id: string): Observable<CategoriaResponse> {
    return this.http.patch<CategoriaResponse>(
      `/api/categorias/${encodeURIComponent(id)}/ativar`,
      {}
    );
  }

  desativarCategoria(id: string): Observable<CategoriaResponse> {
    return this.http.patch<CategoriaResponse>(
      `/api/categorias/${encodeURIComponent(id)}/desativar`,
      {}
    );
  }

  excluirCategoria(id: string): Observable<void> {
    return this.http.delete<void>(`/api/categorias/${encodeURIComponent(id)}`);
  }

  // Equipes
  listarEquipes(apenasAtivas = false): Observable<EquipeResponse[]> {
    const params = new HttpParams().set('apenasAtivas', String(apenasAtivas));
    return this.http.get<EquipeResponse[]>('/api/equipes', { params });
  }

  criarEquipe(payload: EquipeRequest): Observable<EquipeResponse> {
    return this.http.post<EquipeResponse>('/api/equipes', payload);
  }

  atualizarEquipe(id: string, payload: EquipeRequest): Observable<EquipeResponse> {
    return this.http.put<EquipeResponse>(`/api/equipes/${encodeURIComponent(id)}`, payload);
  }

  alterarStatusEquipe(id: string, ativo: boolean): Observable<EquipeResponse> {
    const body: AtualizarStatusRequest = { ativo };
    return this.http.patch<EquipeResponse>(
      `/api/equipes/${encodeURIComponent(id)}/status`,
      body
    );
  }

  // Usuários
  listarUsuarios(filtros: UsuarioFiltros = {}): Observable<PageResponse<UsuarioResponse>> {
    let params = new HttpParams()
      .set('page', String(filtros.page ?? 0))
      .set('size', String(filtros.size ?? 20));

    if (filtros.papel) {
      params = params.set('papel', filtros.papel);
    }
    if (filtros.termo?.trim()) {
      params = params.set('termo', filtros.termo.trim());
    }
    if (filtros.ativo !== null && filtros.ativo !== undefined) {
      params = params.set('ativo', String(filtros.ativo));
    }

    return this.http.get<PageResponse<UsuarioResponse>>('/api/usuarios', { params });
  }

  buscarUsuarioPorId(id: string): Observable<UsuarioResponse> {
    return this.http.get<UsuarioResponse>(`/api/usuarios/${encodeURIComponent(id)}`);
  }

  criarUsuario(payload: CriarUsuarioRequest): Observable<UsuarioResponse> {
    return this.http.post<UsuarioResponse>('/api/usuarios', payload);
  }

  atualizarUsuario(id: string, payload: AtualizarUsuarioRequest): Observable<UsuarioResponse> {
    return this.http.put<UsuarioResponse>(`/api/usuarios/${encodeURIComponent(id)}`, payload);
  }

  alterarStatusUsuario(id: string, ativo: boolean): Observable<UsuarioResponse> {
    const body: AtualizarStatusRequest = { ativo };
    return this.http.patch<UsuarioResponse>(
      `/api/usuarios/${encodeURIComponent(id)}/status`,
      body
    );
  }
}
