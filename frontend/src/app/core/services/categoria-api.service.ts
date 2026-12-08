import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CategoriaResponse } from '../models/categoria.model';

@Injectable({ providedIn: 'root' })
export class CategoriaApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/categorias';

  listar(apenasAtivas = false): Observable<CategoriaResponse[]> {
    const params = new HttpParams().set('apenasAtivas', String(apenasAtivas));
    return this.http.get<CategoriaResponse[]>(this.baseUrl, { params });
  }
}
