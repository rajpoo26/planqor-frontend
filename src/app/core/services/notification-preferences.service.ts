import { Injectable, signal } from '@angular/core';

export interface NotificationPreferences {
  realtime: boolean;
  email: boolean;
  sound: boolean;
}

@Injectable({ providedIn: 'root' })
export class NotificationPreferencesService {
  private readonly key = 'planqor.notification.preferences';
  readonly preferences = signal<NotificationPreferences>({
    realtime: true,
    email: false,
    sound: false
  });

  init(): void {
    const stored = localStorage.getItem(this.key);
    if (!stored) return;
    try {
      const parsed = JSON.parse(stored) as Partial<NotificationPreferences>;
      this.set({
        realtime: parsed.realtime ?? true,
        email: parsed.email ?? false,
        sound: parsed.sound ?? false
      });
    } catch {
      this.set({ realtime: true, email: false, sound: false });
    }
  }

  set(preferences: NotificationPreferences): void {
    this.preferences.set(preferences);
    localStorage.setItem(this.key, JSON.stringify(preferences));
  }
}
