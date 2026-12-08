import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { PageResponse } from '../models/common.model';
import { NotificacaoResponse } from '../models/notificacao.model';

@Injectable({ providedIn: 'root' })
export class NotificacaoApiService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly baseUrl = '/api/notificacoes';

  readonly naoLidasCount = this.auth.unreadNotificationsCount;

  listar(
    apenasNaoLidas = false,
    page = 0,
    size = 20
  ): Observable<PageResponse<NotificacaoResponse>> {
    const params = new HttpParams()
      .set('apenasNaoLidas', String(apenasNaoLidas))
      .set('page', String(page))
      .set('size', String(size));

    return this.http.get<PageResponse<NotificacaoResponse>>(this.baseUrl, { params }).pipe(
      tap((response) => {
        if (apenasNaoLidas) {
          this.auth.setUnreadNotificationsCount(response.totalElements);
        }
      })
    );
  }

  atualizarContadorNaoLidas(): Observable<number> {
    const params = new HttpParams()
      .set('apenasNaoLidas', 'true')
      .set('page', '0')
      .set('size', '1');

    return this.http.get<PageResponse<NotificacaoResponse>>(this.baseUrl, { params }).pipe(
      map((response) => response.totalElements),
      tap((total) => this.auth.setUnreadNotificationsCount(total))
    );
  }

  marcarComoLida(id: string): Observable<NotificacaoResponse> {
    return this.http
      .patch<NotificacaoResponse>(`${this.baseUrl}/${encodeURIComponent(id)}/lida`, {})
      .pipe(
        tap(() => {
          const current = this.naoLidasCount();
          if (current > 0) {
            this.auth.setUnreadNotificationsCount(current - 1);
          }
        })
      );
  }

  marcarTodasComoLidas(): Observable<void> {
    return this.http.patch<void>(`${this.baseUrl}/marcar-todas-lidas`, {}).pipe(
      tap(() => {
        this.auth.setUnreadNotificationsCount(0);
      })
    );
  }
}
