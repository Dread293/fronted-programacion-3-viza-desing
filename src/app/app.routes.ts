import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { roleGuard } from './core/guards/role.guard';
import { AppShellComponent } from './core/layout/app-shell.component';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/autenticacion/pages/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'auth/callback',
    loadComponent: () =>
      import('./features/autenticacion/pages/oauth-callback/oauth-callback.component').then(
        (m) => m.OAuthCallbackComponent,
      ),
  },
  {
    path: '',
    component: AppShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
      {
        path: 'inicio',
        loadComponent: () =>
          import('./features/inicio/pages/inicio/inicio.component').then((m) => m.InicioComponent),
      },

      // CARLOS: Usuarios y Roles
      {
        path: 'usuarios',
        canActivate: [roleGuard],
        data: { roles: ['Administrador'] },
        loadComponent: () =>
          import('./features/usuarios/pages/usuarios-list/usuarios-list.component').then(
            (m) => m.UsuariosListComponent,
          ),
      },

      // GABRIEL: Clientes, Pedidos y Proformas
      {
        path: 'clientes',
        canActivate: [roleGuard],
        data: { roles: ['Administrador', 'Secretaria'] },
        loadComponent: () =>
          import('./features/clientes/pages/clientes-list/clientes-list.component').then(
            (m) => m.ClientesListComponent,
          ),
      },
      {
        path: 'pedidos',
        loadComponent: () =>
          import('./features/pedidos/pages/pedidos-list/pedidos-list.component').then(
            (m) => m.PedidosListComponent,
          ),
      },
      {
        path: 'pedidos/proformas',
        canActivate: [roleGuard],
        data: { roles: ['Administrador', 'Secretaria'] },
        loadComponent: () =>
          import('./features/pedidos/pages/proformas-list/proformas-list.component').then(
            (m) => m.ProformasListComponent,
          ),
      },

      // MELANY: Diseños, Producción y Equipos
      {
        path: 'disenos',
        loadComponent: () =>
          import('./features/disenos/pages/disenos-list/disenos-list.component').then(
            (m) => m.DisenosListComponent,
          ),
      },
      {
        path: 'produccion',
        loadComponent: () =>
          import('./features/produccion/pages/produccion-list/produccion-list.component').then(
            (m) => m.ProduccionListComponent,
          ),
      },
      {
        path: 'equipos',
        loadComponent: () =>
          import('./features/equipos/pages/equipos-list/equipos-list.component').then(
            (m) => m.EquiposListComponent,
          ),
      },

      // LIZ: Inventario
      {
        path: 'inventario',
        loadComponent: () =>
          import('./features/inventario/pages/inventario-list/inventario-list.component').then(
            (m) => m.InventarioListComponent,
          ),
      },

      // MIHAEL: Proveedores, compras y reportes
      {
        path: 'proveedores',
        canActivate: [roleGuard],
        data: { roles: ['Administrador'] },
        loadComponent: () =>
          import('./features/proveedores/pages/proveedores-list/proveedores-list.component').then(
            (m) => m.ProveedoresListComponent,
          ),
      },
      {
        path: 'compras',
        canActivate: [roleGuard],
        data: { roles: ['Administrador'] },
        loadComponent: () =>
          import('./features/compras/pages/compras-list/compras-list.component').then(
            (m) => m.ComprasListComponent,
          ),
      },
      {
        path: 'reportes',
        canActivate: [roleGuard],
        data: { roles: ['Administrador', 'Secretaria'] },
        loadComponent: () =>
          import('./features/reportes/pages/reportes/reportes.component').then(
            (m) => m.ReportesComponent,
          ),
      },

      // YELTSIN: Finanzas
      {
        path: 'pagos',
        canActivate: [roleGuard],
        data: { roles: ['Administrador'] },
        loadComponent: () =>
          import('./features/finanzas/pages/pagos-list/pagos-list.component').then(
            (m) => m.PagosListComponent,
          ),
      },
      {
        path: 'recibos',
        canActivate: [roleGuard],
        data: { roles: ['Administrador'] },
        loadComponent: () =>
          import('./features/finanzas/pages/recibos-list/recibos-list.component').then(
            (m) => m.RecibosListComponent,
          ),
      },

      // YELTSIN: Comunicaciones y Notificaciones
      {
        path: 'comunicaciones',
        loadComponent: () =>
          import('./features/comunicaciones/pages/comunicaciones-list/comunicaciones-list.component').then(
            (m) => m.ComunicacionesListComponent,
          ),
      },
      {
        path: 'notificaciones',
        loadComponent: () =>
          import('./features/notificaciones/pages/notificaciones-list/notificaciones-list.component').then(
            (m) => m.NotificacionesListComponent,
          ),
      },

      // YELTSIN: Alertas
      {
        path: 'alertas',
        canActivate: [roleGuard],
        data: { roles: ['Administrador'] },
        loadComponent: () =>
          import('./features/alertas/pages/alertas-list/alertas-list.component').then(
            (m) => m.AlertasListComponent,
          ),
      },
    ],
  },
  { path: '**', redirectTo: 'inicio' },
];
