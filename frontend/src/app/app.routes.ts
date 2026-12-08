import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard } from './core/auth/auth.guards';
import { AuthService } from './core/auth/auth.service';
import { ShellLayoutComponent } from './shared/components/shell-layout/shell-layout.component';

const roleHomeRedirectGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return router.createUrlTree([auth.getHomeRoute()]);
};

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login-page.component').then((m) => m.LoginPageComponent),
  },
  {
    path: '',
    component: ShellLayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        canActivate: [roleHomeRedirectGuard],
        loadComponent: () =>
          import('./shared/components/phase-placeholder-page.component').then(
            (m) => m.PhasePlaceholderPageComponent
          ),
      },
      {
        path: 'acesso-negado',
        loadComponent: () =>
          import('./features/auth/forbidden-page.component').then((m) => m.ForbiddenPageComponent),
      },
      {
        path: 'solicitante/chamados',
        canActivate: [roleGuard(['SOLICITANTE'])],
        loadComponent: () =>
          import('./features/solicitante/meus-chamados-page.component').then(
            (m) => m.MeusChamadosPageComponent
          ),
      },
      {
        path: 'solicitante/novo-chamado',
        canActivate: [roleGuard(['SOLICITANTE'])],
        loadComponent: () =>
          import('./features/solicitante/abrir-chamado-page.component').then(
            (m) => m.AbrirChamadoPageComponent
          ),
      },
      {
        path: 'notificacoes',
        loadComponent: () =>
          import('./features/notificacoes/notificacoes-page.component').then(
            (m) => m.NotificacoesPageComponent
          ),
      },
      {
        path: 'chamados/:id',
        loadComponent: () =>
          import('./features/chamados/chamado-detalhe-page.component').then(
            (m) => m.ChamadoDetalhePageComponent
          ),
      },
      {
        path: 'operacao/fila',
        canActivate: [roleGuard(['TECNICO', 'ATENDENTE', 'ADMIN'])],
        loadComponent: () =>
          import('./features/operacao/fila-atendimento-page.component').then(
            (m) => m.FilaAtendimentoPageComponent
          ),
      },
      {
        path: 'operacao/meus-atendimentos',
        canActivate: [roleGuard(['TECNICO'])],
        loadComponent: () =>
          import('./features/operacao/meus-atendimentos-page.component').then(
            (m) => m.MeusAtendimentosPageComponent
          ),
      },
      {
        path: 'operacao/balcao',
        canActivate: [roleGuard(['ATENDENTE'])],
        loadComponent: () =>
          import('./features/operacao/abrir-balcao-page.component').then(
            (m) => m.AbrirBalcaoPageComponent
          ),
      },
      {
        path: 'admin/relatorios',
        canActivate: [roleGuard(['ADMIN'])],
        loadComponent: () =>
          import('./features/admin/relatorios-admin-page.component').then(
            (m) => m.RelatoriosAdminPageComponent
          ),
      },
      {
        path: 'admin/categorias',
        canActivate: [roleGuard(['ADMIN'])],
        loadComponent: () =>
          import('./features/admin/categorias-admin-page.component').then(
            (m) => m.CategoriasAdminPageComponent
          ),
      },
      {
        path: 'admin/equipes',
        canActivate: [roleGuard(['ADMIN'])],
        loadComponent: () =>
          import('./features/admin/equipes-admin-page.component').then(
            (m) => m.EquipesAdminPageComponent
          ),
      },
      {
        path: 'admin/usuarios',
        canActivate: [roleGuard(['ADMIN'])],
        loadComponent: () =>
          import('./features/admin/usuarios-admin-page.component').then(
            (m) => m.UsuariosAdminPageComponent
          ),
      },
    ],
  },
  {
    path: '**',
    loadComponent: () =>
      import('./features/auth/not-found-page.component').then((m) => m.NotFoundPageComponent),
  },
];
