import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  const allowed = route.data?.['roles'] as string[] | undefined;
  if (auth.hasRole(allowed)) {
    return true;
  }

  toast.warning('No tienes permisos para acceder a este módulo.');
  return router.createUrlTree(['/inicio']);
};

