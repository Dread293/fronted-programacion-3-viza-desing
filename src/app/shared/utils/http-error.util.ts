import { HttpErrorResponse } from '@angular/common/http';

export function extractApiError(err: unknown, fallback = 'Ocurrió un error inesperado.'): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'No se pudo conectar con el servidor (http://localhost:5110). Verifica que el backend esté activo.';
    }
    const body = err.error;
    if (body && typeof body === 'object') {
      if ('mensaje' in body && typeof body.mensaje === 'string') {
        return body.mensaje;
      }
      if ('title' in body && typeof body.title === 'string') {
        return body.title;
      }
      if ('errors' in body && body.errors && typeof body.errors === 'object') {
        const firstKey = Object.keys(body.errors)[0];
        const msgs = (body.errors as Record<string, unknown>)[firstKey];
        if (Array.isArray(msgs) && msgs.length > 0) {
          return String(msgs[0]);
        }
      }
    }
    if (typeof body === 'string' && body.trim().length > 0 && body.length < 220) {
      return body;
    }
  }
  return fallback;
}

