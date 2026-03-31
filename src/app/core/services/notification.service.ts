import { computed, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import { NotificationPreferencesService } from './notification-preferences.service';
import { SocketService } from './socket.service';

export interface NotificationItem {
  _id: string;
  type: string;
  message: string;
  entityId?: string;
  isRead: boolean;
  createdAt?: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  readonly notifications = signal<NotificationItem[]>([]);
  readonly unreadCount = computed(
    () => this.notifications().filter((notification) => !notification.isRead).length
  );

  constructor(
    private readonly api: ApiService,
    private readonly notificationPreferencesService: NotificationPreferencesService,
    socket: SocketService
  ) {
    socket.on<NotificationItem>('notification_created').subscribe((notification) => {
      if (!this.notificationPreferencesService.preferences().realtime) {
        return;
      }
      this.upsert(notification, true);
    });
  }

  load(): Observable<NotificationItem[]> {
    return this.api.get<NotificationItem[]>('/notifications').pipe(
      tap((list) => {
        this.notifications.set(
          [...list].sort(
            (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
          )
        );
      })
    );
  }

  markRead(id: string) {
    return this.api.patch<NotificationItem>(`/notifications/${id}/read`, {}).pipe(
      tap((updated) => {
        this.upsert({ ...updated, isRead: true });
      })
    );
  }

  private upsert(notification: NotificationItem, prepend = false) {
    this.notifications.update((current) => {
      const next = current.filter((item) => item._id !== notification._id);
      if (prepend) {
        return [notification, ...next];
      }
      const merged = [...next, notification];
      return merged.sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
    });
  }
}
