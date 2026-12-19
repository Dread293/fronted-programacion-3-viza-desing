import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';

const ERROR_MESSAGES: Record<string, string> = {
  login_fallido: 'No se pudo completar el inicio de sesión con el proveedor externo.',
  correo_no_verificado: 'El proveedor externo no confirmó un correo verificado.',
  usuario_no_registrado: 'Tu correo no está registrado en Viza Design. Solicita acceso al administrador.',
  usuario_inactivo: 'Tu cuenta se encuentra inactiva. Contacta al administrador.',
};

@Component({
  selector: 'app-oauth-callback',
  standalone: true,
  imports: [SkeletonComponent, RouterLink],
  template: `
    <div class="callback-page">
      <div class="callback-card glass-panel">
        @if (errorMsg()) {
          <h2>No se pudo iniciar sesión</h2>
          <p class="error-banner">{{ errorMsg() }}</p>
          <a routerLink="/login" class="btn btn-primary">Volver al inicio de sesión</a>
        } @else {
          <h2>Verificando acceso...</h2>
          <p class="sub">Estamos validando tu sesión con Viza Design.</p>
          <app-skeleton variant="line" [rows]="3" />
        }
      </div>
    </div>
  `,
  styles: [
    `
      .callback-page {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 1.5rem;
        background: var(--bg-canvas-gradient);
      }
      .callback-card {
        width: min(94vw, 440px);
        padding: 2rem;
        display: flex;
        flex-direction: column;
        gap: 1rem;
        text-align: center;
      }
      .sub {
        color: var(--text-muted);
        font-size: 0.9rem;
      }
    `,
  ],
})
export class OAuthCallbackComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly errorMsg = signal<string | null>(null);

  ngOnInit(): void {
    const hash = window.location.hash.replace(/^#/, '');
    const params = new URLSearchParams(hash);
    const token = params.get('token');
    const error = params.get('error');

    if (error) {
      this.errorMsg.set(ERROR_MESSAGES[error] ?? 'Error de autenticación externa.');
      return;
    }

    if (token) {
      const user = this.auth.completeOAuthLogin(token);
      if (user) {
        this.toast.success(`Bienvenido, ${user.nombre || user.correo}`);
        this.router.navigateByUrl('/inicio', { replaceUrl: true });
        return;
      }
    }

    this.errorMsg.set('Token de sesión no válido o expirado.');
  }
}

