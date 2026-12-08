import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PageResponse } from '../models/common.model';
import { UsuarioResponse } from '../models/usuario.model';

@Injectable({ providedIn: 'root' })
export class UsuarioApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/usuarios';

  buscarSolicitantesParaBalcao(
    termo = '',
    page = 0,
    size = 20
  ): Observable<PageResponse<UsuarioResponse>> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));

    if (termo.trim()) {
      params = params.set('termo', termo.trim());
    }

    return this.http.get<PageResponse<UsuarioResponse>>(this.baseUrl, { params });
  }
}
