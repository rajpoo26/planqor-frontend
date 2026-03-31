import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class SocketService {
  private socket?: Socket;
  constructor(private readonly authService: AuthService) {}

  connect(): void {
    if (this.socket) return;
    const token = this.authService.accessToken() || '';
    if (!token) return;
    this.socket = io(environment.socketUrl, {
      transports: ['websocket'],
      auth: { token: `Bearer ${token}` }
    });
    const user = localStorage.getItem('user');
    if (user) {
      const parsed = JSON.parse(user) as { organizationId: string };
      this.socket.emit('join_organization', parsed.organizationId);
    }
  }

  joinProject(projectId: string): void {
    const user = localStorage.getItem('user');
    const organizationId = user ? (JSON.parse(user) as { organizationId: string }).organizationId : '';
    this.socket?.emit('join_project', { organizationId, projectId });
  }

  on<T>(event: string): Observable<T> {
    return new Observable<T>((subscriber) => {
      this.socket?.on(event, (payload: T) => subscriber.next(payload));
      return () => this.socket?.off(event);
    });
  }

  emit(event: string, payload: unknown): void {
    this.socket?.emit(event, payload);
  }
}
