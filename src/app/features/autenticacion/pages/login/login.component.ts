import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { ThemeService } from '../../../../core/services/theme.service';
import { ToastService } from '../../../../core/services/toast.service';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { extractApiError } from '../../../../shared/utils/http-error.util';

const REMEMBER_EMAIL_KEY = 'viza_remember_email';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, IconComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  readonly theme = inject(ThemeService);

  readonly loading = signal(false);
  readonly showPassword = signal(false);
  readonly errorMsg = signal<string | null>(null);
  readonly oauthProviders = signal<string[]>([]);

  readonly logoSrc = computed(() =>
    this.theme.isDark() ? '/assets/logo-dark-bg.png' : '/assets/logo-light-bg.png'
  );

  readonly form = this.fb.nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
    contrasena: ['', [Validators.required]],
    recordar: [true],
  });

  ngOnInit(): void {
    try {
      const remembered = localStorage.getItem(REMEMBER_EMAIL_KEY);
      if (remembered) {
        this.form.patchValue({ correo: remembered, recordar: true });
      }
    } catch {
      // ignore
    }

    this.auth.listarProveedoresOAuth().subscribe({
      next: (providers) => this.oauthProviders.set(providers ?? []),
      error: () => this.oauthProviders.set([]),
    });
  }

  togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { correo, contrasena, recordar } = this.form.getRawValue();
    this.loading.set(true);
    this.errorMsg.set(null);

    try {
      if (recordar) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, correo.trim());
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }
    } catch {
      // ignore
    }

    this.auth.login({ correo: correo.trim(), contrasena }).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.toast.success(`Bienvenido, ${res.usuario.nombre || res.usuario.correo}`);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        this.router.navigateByUrl(returnUrl || '/inicio');
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(extractApiError(err, 'Correo o contraseña incorrectos.'));
      },
    });
  }

  startOAuth(provider: string): void {
    window.location.href = this.auth.getOAuthLoginUrl(provider);
  }
    oauthIcon(provider: string): string {
    const key = provider.toLowerCase();
    if (key === 'github') {
      return this.theme.isDark() ? '/assets/oauth/github-white.svg' : '/assets/oauth/github.svg';
    }
    return `/assets/oauth/${key}.svg`;
  }

  showForgotInfo(): void {
    this.toast.info('Contacta al administrador del taller para restablecer tu contraseña.');
  }
}

