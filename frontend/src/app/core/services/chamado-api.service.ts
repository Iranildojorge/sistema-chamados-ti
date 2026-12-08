import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AbrirChamadoAtendenteRequest,
  AbrirChamadoRequest,
  AtualizarChamadoRequest,
  ChamadoDetalheResponse,
  ChamadoFiltros,
  ChamadoResumoResponse,
  ConfirmarResolucaoRequest,
  EncaminharChamadoRequest,
  FilaChamadoFiltros,
  HistoricoChamadoResponse,
  ReabrirChamadoRequest,
  RegistrarSolucaoRequest,
} from '../models/chamado.model';
import { PageResponse } from '../models/common.model';

@Injectable({ providedIn: 'root' })
export class ChamadoApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/chamados';

  listar(filtros: ChamadoFiltros = {}): Observable<PageResponse<ChamadoResumoResponse>> {
    let params = new HttpParams()
      .set('page', String(filtros.page ?? 0))
      .set('size', String(filtros.size ?? 20));

    if (filtros.sort) {
      params = params.set('sort', filtros.sort);
    }
    if (filtros.status) {
      params = params.set('status', filtros.status);
    }
    if (filtros.prioridade) {
      params = params.set('prioridade', filtros.prioridade);
    }
    if (filtros.setor?.trim()) {
      params = params.set('setor', filtros.setor.trim());
    }
    if (filtros.categoriaId) {
      params = params.set('categoriaId', filtros.categoriaId);
    }
    if (filtros.tecnicoId) {
      params = params.set('tecnicoId', filtros.tecnicoId);
    }
    if (filtros.equipeId) {
      params = params.set('equipeId', filtros.equipeId);
    }
    if (filtros.dataInicio) {
      params = params.set('dataInicio', filtros.dataInicio);
    }
    if (filtros.dataFim) {
      params = params.set('dataFim', filtros.dataFim);
    }
    if (filtros.protocolo?.trim()) {
      params = params.set('protocolo', filtros.protocolo.trim());
    }
    if (filtros.termo?.trim()) {
      params = params.set('termo', filtros.termo.trim());
    }

    return this.http.get<PageResponse<ChamadoResumoResponse>>(this.baseUrl, { params });
  }

  buscarPorId(id: string): Observable<ChamadoDetalheResponse> {
    return this.http.get<ChamadoDetalheResponse>(`${this.baseUrl}/${encodeURIComponent(id)}`);
  }

  buscarPorProtocolo(protocolo: string): Observable<ChamadoDetalheResponse> {
    return this.http.get<ChamadoDetalheResponse>(
      `${this.baseUrl}/protocolo/${encodeURIComponent(protocolo.trim())}`
    );
  }

  listarHistorico(id: string): Observable<HistoricoChamadoResponse[]> {
    return this.http.get<HistoricoChamadoResponse[]>(
      `${this.baseUrl}/${encodeURIComponent(id)}/historico`
    );
  }

  abrirComoSolicitante(payload: AbrirChamadoRequest): Observable<ChamadoDetalheResponse> {
    return this.http.post<ChamadoDetalheResponse>(this.baseUrl, payload);
  }

  abrirComoAtendente(payload: AbrirChamadoAtendenteRequest): Observable<ChamadoDetalheResponse> {
    return this.http.post<ChamadoDetalheResponse>(`${this.baseUrl}/atendente`, payload);
  }

  listarFila(filtros: FilaChamadoFiltros = {}): Observable<PageResponse<ChamadoResumoResponse>> {
    let params = new HttpParams()
      .set('page', String(filtros.page ?? 0))
      .set('size', String(filtros.size ?? 20));

    if (filtros.prioridade) {
      params = params.set('prioridade', filtros.prioridade);
    }
    if (filtros.categoriaId) {
      params = params.set('categoriaId', filtros.categoriaId);
    }
    if (filtros.setor?.trim()) {
      params = params.set('setor', filtros.setor.trim());
    }
    if (filtros.equipeId) {
      params = params.set('equipeId', filtros.equipeId);
    }

    return this.http.get<PageResponse<ChamadoResumoResponse>>(`${this.baseUrl}/fila`, { params });
  }

  atualizarEnquantoAberto(
    id: string,
    payload: AtualizarChamadoRequest
  ): Observable<ChamadoDetalheResponse> {
    return this.http.put<ChamadoDetalheResponse>(
      `${this.baseUrl}/${encodeURIComponent(id)}`,
      payload
    );
  }

  encaminhar(id: string, payload: EncaminharChamadoRequest): Observable<ChamadoDetalheResponse> {
    return this.http.patch<ChamadoDetalheResponse>(
      `${this.baseUrl}/${encodeURIComponent(id)}/encaminhar`,
      payload
    );
  }

  assumir(id: string): Observable<ChamadoDetalheResponse> {
    return this.http.patch<ChamadoDetalheResponse>(
      `${this.baseUrl}/${encodeURIComponent(id)}/assumir`,
      {}
    );
  }

  registrarSolucao(
    id: string,
    payload: RegistrarSolucaoRequest
  ): Observable<ChamadoDetalheResponse> {
    return this.http.patch<ChamadoDetalheResponse>(
      `${this.baseUrl}/${encodeURIComponent(id)}/solucao`,
      payload
    );
  }

  confirmarResolucao(
    id: string,
    payload?: ConfirmarResolucaoRequest
  ): Observable<ChamadoDetalheResponse> {
    return this.http.patch<ChamadoDetalheResponse>(
      `${this.baseUrl}/${encodeURIComponent(id)}/confirmar`,
      payload ?? {}
    );
  }

  reabrir(id: string, payload: ReabrirChamadoRequest): Observable<ChamadoDetalheResponse> {
    return this.http.patch<ChamadoDetalheResponse>(
      `${this.baseUrl}/${encodeURIComponent(id)}/reabrir`,
      payload
    );
  }
}
