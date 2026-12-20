import { Injectable, inject } from '@angular/core';
import { HubConnection, HubConnectionBuilder, HubConnectionState } from '@microsoft/signalr';
import { Subject } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';

@Injectable({
  providedIn: 'root',
})
export class SignalRService {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  private connection: HubConnection | null = null;
  private starting: Promise<void> | null = null;

  private readonly notificacionSubject = new Subject<void>();
  private readonly comunicacionSubject = new Subject<void>();
  private readonly alertaSubject = new Subject<void>();
  private readonly inventarioSubject = new Subject<void>();

  readonly notificacionRecibida$ = this.notificacionSubject.asObservable();

  readonly comunicacionRecibida$ = this.comunicacionSubject.asObservable();

  readonly alertaRecibida$ = this.alertaSubject.asObservable();

  readonly inventarioActualizado$ = this.inventarioSubject.asObservable();

  async connect(): Promise<void> {
    const token = this.auth.token();

    if (!token || !this.auth.isAuthenticated()) return;

    if (
      this.connection?.state === HubConnectionState.Connected ||
      this.connection?.state === HubConnectionState.Connecting ||
      this.connection?.state === HubConnectionState.Reconnecting
    ) {
      return;
    }

    if (this.starting) return this.starting;

    const connection = new HubConnectionBuilder()
      .withUrl(`${environment.apiUrl}/hubs/notificaciones`, {
        accessTokenFactory: () => this.auth.token() ?? '',
      })
      .withAutomaticReconnect()
      .build();

    this.connection = connection;

    // NOTIFICACIONES

    connection.on('RecibirNotificacion', (mensaje: string) => {
      this.toast.info(`Nueva notificación: ${mensaje}`);
      this.notificacionSubject.next();
    });

    connection.on('NotificacionActualizada', (id: number) => {
      console.log('Notificación actualizada:', id);
      this.notificacionSubject.next();
    });

    connection.on('NotificacionEliminada', (id: number) => {
      console.log('Notificación eliminada:', id);
      this.notificacionSubject.next();
    });

    // COMUNICACIONES

    connection.on('RecibirComunicacion', (data: unknown) => {
      let mensaje = 'Has recibido una nueva comunicación.';

      if (typeof data === 'string' && data.trim()) {
        mensaje = data;
      } else if (data && typeof data === 'object' && 'mensaje' in data) {
        const value = (data as { mensaje?: unknown }).mensaje;

        if (typeof value === 'string' && value.trim()) {
          mensaje = value;
        }
      }

      this.toast.info(mensaje);
      this.comunicacionSubject.next();
    });

    connection.on('ComunicacionActualizada', (id: number) => {
      console.log('Comunicación actualizada:', id);
      this.comunicacionSubject.next();
    });

    connection.on('ComunicacionLeida', (id: number) => {
      console.log('Comunicación marcada como leída:', id);
      this.comunicacionSubject.next();
    });

    connection.on('ComunicacionEliminada', (id: number) => {
      console.log('Comunicación eliminada:', id);
      this.comunicacionSubject.next();
    });

    // ALERTAS

    connection.on('AlertaCreada', (id: number) => {
      console.log('Alerta creada:', id);
      this.alertaSubject.next();
    });

    connection.on('AlertaActualizada', (id: number) => {
      console.log('Alerta actualizada:', id);
      this.alertaSubject.next();
    });

    connection.on('AlertaEliminada', (id: number) => {
      console.log('Alerta eliminada:', id);
      this.alertaSubject.next();
    });

    // INVENTARIO

    connection.on('InventarioActualizado', () => {
      console.log('Inventario actualizado en tiempo real.');
      this.inventarioSubject.next();
    });

    // RECONEXIÓN

    connection.onreconnected(() => {
      this.toast.success('Conexión en tiempo real restablecida.');
    });

    this.starting = connection
      .start()
      .catch((error) => {
        if (this.connection === connection) {
          this.connection = null;
        }

        console.error('Error al conectar con SignalR:', error);
        this.toast.warning('No se pudo establecer la conexión en tiempo real.');
      })
      .finally(() => {
        this.starting = null;
      });

    await this.starting;
  }

  async disconnect(): Promise<void> {
    const connection = this.connection;
    this.connection = null;

    if (!connection) return;

    try {
      await connection.stop();
    } catch (error) {
      console.error('Error al cerrar la conexión SignalR:', error);
    }
  }
}
