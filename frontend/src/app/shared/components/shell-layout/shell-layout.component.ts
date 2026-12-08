import { Component, OnInit, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { Papel } from '../../../core/models/common.model';
import { NotificacaoApiService } from '../../../core/services/notificacao-api.service';

interface MenuItem {
  label: string;
  route: string;
  showUnreadBadge?: boolean;
}

const MENU_BY_ROLE: Record<Papel, MenuItem[]> = {
  SOLICITANTE: [
    { label: 'Meus Chamados', route: '/solicitante/chamados' },
    { label: '+ Novo Chamado', route: '/solicitante/novo-chamado' },
    { label: 'Notificações', route: '/notificacoes', showUnreadBadge: true },
  ],
  TECNICO: [
    { label: 'Fila de Chamados', route: '/operacao/fila' },
    { label: 'Meus Atendimentos', route: '/operacao/meus-atendimentos' },
    { label: 'Notificações', route: '/notificacoes', showUnreadBadge: true },
  ],
  ATENDENTE: [
    { label: 'Fila de Chamados', route: '/operacao/fila' },
    { label: 'Abrir no Balcão', route: '/operacao/balcao' },
    { label: 'Notificações', route: '/notificacoes', showUnreadBadge: true },
  ],
  ADMIN: [
    { label: 'Relatórios e Indicadores', route: '/admin/relatorios' },
    { label: 'Gerenciar Categorias', route: '/admin/categorias' },
    { label: 'Gerenciar Equipes', route: '/admin/equipes' },
    { label: 'Gerenciar Usuários', route: '/admin/usuarios' },
    { label: 'Fila Geral', route: '/operacao/fila' },
    { label: 'Notificações', route: '/notificacoes', showUnreadBadge: true },
  ],
};

@Component({
  selector: 'app-shell-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="shell-root">
      <header class="topbar">
        <a class="brand" [routerLink]="auth.getHomeRoute()">{{ topbarTitle() }}</a>
        <div class="topbar-right">
          <span class="profile-badge">
            Perfil: {{ auth.currentRoleLabel() }}
            @if (auth.currentUser()?.nome; as nome) {
              <span>· {{ nome }}</span>
            }
          </span>
          <button type="button" class="btn-logout" (click)="auth.logout()">Sair</button>
        </div>
      </header>

      <div class="shell-body">
        <aside class="sidebar" aria-label="Menu principal">
          <nav class="nav-list">
            @for (item of menuItems(); track item.route) {
              <a
                class="nav-item"
                [routerLink]="item.route"
                routerLinkActive="active"
                [routerLinkActiveOptions]="{ exact: false }"
              >
                <span>{{ item.label }}</span>
                @if (item.showUnreadBadge && auth.unreadNotificationsCount() > 0) {
                  <span class="unread-pill">({{ auth.unreadNotificationsCount() }})</span>
                }
              </a>
            }
          </nav>
        </aside>

        <main class="content">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: [
    `
      .shell-root {
        min-height: 100vh;
        display: flex;
        flex-direction: column;
        background: var(--color-bg);
      }

      .topbar {
        height: 55px;
        padding: 0 24px;
        background: var(--color-surface);
        border-bottom: 1px solid var(--color-border-subtle);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        position: sticky;
        top: 0;
        z-index: 20;
      }

      .brand {
        font-size: 18px;
        font-weight: 700;
        color: var(--color-text);
        text-decoration: none;
      }

      .topbar-right {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .profile-badge {
        background: var(--color-surface-muted);
        color: var(--color-text-strong);
        border: 1px solid var(--color-border-subtle);
        border-radius: 20px;
        padding: 4px 12px;
        font-size: 12px;
        font-weight: 600;
      }

      .btn-logout {
        border: 1px solid var(--color-border);
        background: var(--color-surface);
        color: var(--color-text-strong);
        border-radius: var(--radius-md);
        padding: 5px 12px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }

      .btn-logout:hover {
        background: var(--color-surface-muted);
      }

      .shell-body {
        flex: 1;
        display: flex;
        min-height: calc(100vh - 55px);
      }

      .sidebar {
        width: 220px;
        flex-shrink: 0;
        background: var(--color-surface);
        border-right: 1px solid var(--color-border-subtle);
        padding: 20px 16px;
      }

      .nav-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .nav-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 9px 12px;
        border-radius: var(--radius-md);
        font-size: 14px;
        font-weight: 500;
        color: var(--color-text-muted);
        text-decoration: none;
        transition: background-color 0.15s ease, color 0.15s ease;
      }

      .nav-item:hover {
        background: var(--color-surface-muted);
        color: var(--color-text);
        text-decoration: none;
      }

      .nav-item.active {
        background: var(--color-primary-soft);
        color: var(--color-info-text);
        font-weight: 600;
      }

      .unread-pill {
        font-size: 12px;
        font-weight: 700;
      }

      .content {
        flex: 1;
        padding: 28px;
        min-width: 0;
      }

      @media (max-width: 820px) {
        .shell-body {
          flex-direction: column;
        }

        .sidebar {
          width: 100%;
          border-right: none;
          border-bottom: 1px solid var(--color-border-subtle);
          padding: 12px 16px;
        }

        .nav-list {
          flex-direction: row;
          flex-wrap: wrap;
        }

        .content {
          padding: 16px;
        }
      }
    `,
  ],
})
export class ShellLayoutComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly notificacaoApi = inject(NotificacaoApiService);

  ngOnInit(): void {
    if (this.auth.isAuthenticated()) {
      this.notificacaoApi.atualizarContadorNaoLidas().subscribe({ error: () => undefined });
    }
  }

  readonly topbarTitle = computed(() => {
    const role = this.auth.currentRole();
    if (role === 'TECNICO' || role === 'ATENDENTE') {
      return 'HelpDesk TI — Operação Técnica';
    }
    if (role === 'ADMIN') {
      return 'HelpDesk TI — Administração';
    }
    return 'HelpDesk TI';
  });

  readonly menuItems = computed<MenuItem[]>(() => {
    const role = this.auth.currentRole();
    return role ? MENU_BY_ROLE[role] : [];
  });
}
