import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AnexoResponse } from '../models/anexo.model';

@Injectable({ providedIn: 'root' })
export class AnexoApiService {
  private readonly http = inject(HttpClient);

  listar(chamadoId: string): Observable<AnexoResponse[]> {
    return this.http.get<AnexoResponse[]>(
      `/api/chamados/${encodeURIComponent(chamadoId)}/anexos`
    );
  }

  upload(chamadoId: string, file: File): Observable<AnexoResponse> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    return this.http.post<AnexoResponse>(
      `/api/chamados/${encodeURIComponent(chamadoId)}/anexos`,
      formData
    );
  }

  download(chamadoId: string, anexoId: string): Observable<Blob> {
    return this.http.get(
      `/api/chamados/${encodeURIComponent(chamadoId)}/anexos/${encodeURIComponent(anexoId)}/download`,
      { responseType: 'blob' }
    );
  }
}
