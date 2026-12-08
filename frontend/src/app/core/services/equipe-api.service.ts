import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { EquipeResponse } from '../models/equipe.model';

@Injectable({ providedIn: 'root' })
export class EquipeApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/equipes';

  listar(apenasAtivas = false): Observable<EquipeResponse[]> {
    const params = new HttpParams().set('apenasAtivas', String(apenasAtivas));
    return this.http.get<EquipeResponse[]>(this.baseUrl, { params });
  }
}
