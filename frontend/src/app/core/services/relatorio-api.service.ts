import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { FormatoRelatorio } from '../models/common.model';
import { IndicadoresRelatorioResponse, RelatorioFiltros } from '../models/relatorio.model';

@Injectable({ providedIn: 'root' })
export class RelatorioApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/relatorios';

  obterIndicadores(filtros: RelatorioFiltros = {}): Observable<IndicadoresRelatorioResponse> {
    const params = this.buildParams(filtros);
    return this.http.get<IndicadoresRelatorioResponse>(`${this.baseUrl}/indicadores`, { params });
  }

  exportar(formato: FormatoRelatorio, filtros: RelatorioFiltros = {}): Observable<Blob> {
    const params = this.buildParams(filtros).set('formato', formato);
    return this.http.get(`${this.baseUrl}/exportar`, {
      params,
      responseType: 'blob',
    });
  }

  private buildParams(filtros: RelatorioFiltros): HttpParams {
    let params = new HttpParams();

    if (filtros.dataInicio) {
      params = params.set('dataInicio', filtros.dataInicio);
    }
    if (filtros.dataFim) {
      params = params.set('dataFim', filtros.dataFim);
    }
    if (filtros.categoriaId) {
      params = params.set('categoriaId', filtros.categoriaId);
    }
    if (filtros.prioridade) {
      params = params.set('prioridade', filtros.prioridade);
    }
    if (filtros.setor?.trim()) {
      params = params.set('setor', filtros.setor.trim());
    }
    if (filtros.equipeId) {
      params = params.set('equipeId', filtros.equipeId);
    }

    return params;
  }
}
