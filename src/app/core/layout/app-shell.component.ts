import { Component, computed, inject, signal, effect } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { SignalRService } from '../services/signalr.service';
import { ThemeService } from '../services/theme.service';
import { ToastService } from '../services/toast.service';
import { IconComponent, IconName } from '../../shared/components/icon/icon.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { extractApiError } from '../../shared/utils/http-error.util';

interface NavItem {
  label: string;
  route: string;
  icon: IconName;
  roles?: string[];
  exact?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    IconComponent,
    ModalComponent,
    ReactiveFormsModule,
  ],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.scss',
})
export class AppShellComponent {
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);

  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly signalR = inject(SignalRService);

  readonly sidebarCollapsed = signal(false);
  readonly mobileOpen = signal(false);
  readonly passwordModalOpen = signal(false);
  readonly savingPassword = signal(false);
  readonly passwordError = signal<string | null>(null);

  readonly passwordForm = this.fb.nonNullable.group({
    contrasenaActual: [''],
    contrasenaNueva: ['', [Validators.required, Validators.minLength(6)]],
    confirmar: ['', [Validators.required]],
  });

  constructor() {
    effect(() => {
      const token = this.auth.token();
      const authenticated = this.auth.isAuthenticated();

      if (token && authenticated) {
        void this.signalR.connect();
      } else {
        void this.signalR.disconnect();
      }
    });
  }

  private readonly allGroups: NavGroup[] = [
    {
      title: 'General',
      items: [{ label: 'Inicio', route: '/inicio', icon: 'home', exact: true }],
    },
    {
      title: 'Comercial',
      items: [
        {
          label: 'Clientes',
          route: '/clientes',
          icon: 'users',
          roles: ['Administrador', 'Secretaria'],
        },
        {
          label: 'Pedidos',
          route: '/pedidos',
          icon: 'orders',
          exact: true,
        },
        {
          label: 'Proformas',
          route: '/pedidos/proformas',
          icon: 'file-text',
          roles: ['Administrador', 'Secretaria'],
        },
      ],
    },
    {
      title: 'Producción',
      items: [
        { label: 'Diseños', route: '/disenos', icon: 'palette' },
        { label: 'Producción / Taller', route: '/produccion', icon: 'scissors' },
        { label: 'Equipos', route: '/equipos', icon: 'wrench' },
        { label: 'Inventario', route: '/inventario', icon: 'boxes' },
      ],
    },
    {
      title: 'Abastecimiento',
      items: [
        {
          label: 'Proveedores',
          route: '/proveedores',
          icon: 'warehouse',
          roles: ['Administrador'],
        },
        {
          label: 'Compras',
          route: '/compras',
          icon: 'download',
          roles: ['Administrador'],
        },
      ],
    },
    {
      title: 'Sistema',
      items: [
        {
          label: 'Reportes',
          route: '/reportes',
          icon: 'eye',
          roles: ['Administrador', 'Secretaria'],
        },
        {
          label: 'Administración',
          route: '/usuarios',
          icon: 'shield',
          roles: ['Administrador'],
        },
        {
          label: 'Pagos',
          route: '/pagos',
          icon: 'file-text',
          roles: ['Administrador'],
        },
        {
          label: 'Recibos',
          route: '/recibos',
          icon: 'file-text',
          roles: ['Administrador'],
        },
        {
          label: 'Comunicaciones',
          route: '/comunicaciones',
          icon: 'mail',
        },
        {
          label: 'Notificaciones',
          route: '/notificaciones',
          icon: 'mail',
        },
        {
          label: 'Alertas',
          route: '/alertas',
          icon: 'eye',
          roles: ['Administrador'],
        },
      ],
    },
  ];

  readonly navGroups = computed(() =>
    this.allGroups
      .map((group) => ({
        title: group.title,
        items: group.items.map((item) => ({
          ...item,
          allowed: this.auth.hasRole(item.roles),
        })),
      }))
      .filter((group) => group.items.some((item) => item.allowed)),
  );

  readonly logoSrc = computed(() =>
    this.theme.isDark() ? '/assets/logo-dark-bg.png' : '/assets/logo-light-bg.png',
  );

  toggleSidebar(): void {
    this.sidebarCollapsed.update((value) => !value);
  }

  toggleMobile(): void {
    this.mobileOpen.update((value) => !value);
  }

  closeMobile(): void {
    this.mobileOpen.set(false);
  }

  openPasswordModal(): void {
    this.passwordError.set(null);
    this.passwordForm.reset({
      contrasenaActual: '',
      contrasenaNueva: '',
      confirmar: '',
    });
    this.passwordModalOpen.set(true);
  }

  submitPasswordChange(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    const { contrasenaActual, contrasenaNueva, confirmar } = this.passwordForm.getRawValue();

    if (contrasenaNueva !== confirmar) {
      this.passwordError.set('La nueva contraseña y la confirmación no coinciden.');
      return;
    }

    this.savingPassword.set(true);
    this.passwordError.set(null);

    this.auth
      .cambiarContrasena({
        contrasenaActual: contrasenaActual.trim() || null,
        contrasenaNueva,
      })
      .subscribe({
        next: (res) => {
          this.savingPassword.set(false);
          this.passwordModalOpen.set(false);
          this.toast.success(res.mensaje || 'Contraseña actualizada correctamente.');
        },
        error: (err) => {
          this.savingPassword.set(false);
          this.passwordError.set(extractApiError(err, 'No se pudo cambiar la contraseña.'));
        },
      });
  }

  logout(): void {
    this.auth.logout(true);
  }
}
