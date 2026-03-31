import { Injectable, signal } from '@angular/core';
import { catchError, of, tap } from 'rxjs';
import { ApiService } from './api.service';
import { NotificationPreferencesService } from './notification-preferences.service';
import { ThemeMode, ThemeService } from './theme.service';
import { Lang, TranslationService } from './translation.service';

export interface UserSettingsModel {
  themeMode: ThemeMode;
  language: Lang;
  customPrimary: string;
  notifications: {
    realtime: boolean;
    email: boolean;
    sound: boolean;
  };
}

interface UserProfileResponse {
  settings?: Partial<UserSettingsModel>;
}

@Injectable({ providedIn: 'root' })
export class UserSettingsService {
  private readonly key = 'planqor.user.settings';
  readonly settings = signal<UserSettingsModel>({
    themeMode: 'light',
    language: 'en',
    customPrimary: '#6c5ce7',
    notifications: {
      realtime: true,
      email: false,
      sound: false
    }
  });

  constructor(
    private readonly api: ApiService,
    private readonly themeService: ThemeService,
    private readonly translationService: TranslationService,
    private readonly notificationPreferencesService: NotificationPreferencesService
  ) {}

  init() {
    this.apply(this.settings());
    const local = this.readLocal();
    if (local) {
      this.apply(local);
    }
    return this.api.get<UserProfileResponse>('/users/me').pipe(
      tap((profile) => {
        if (!profile?.settings) return;
        const merged = this.mergeSettings(this.settings(), profile.settings);
        this.apply(merged);
        this.persistLocal(merged);
      }),
      catchError(() => of(this.settings()))
    );
  }

  update(patch: Partial<UserSettingsModel>) {
    const next = this.mergeSettings(this.settings(), patch);
    this.apply(next);
    this.persistLocal(next);
    return this.api.patch('/users/me/settings', patch).pipe(catchError(() => of(next)));
  }

  private apply(settings: UserSettingsModel): void {
    this.settings.set(settings);
    this.themeService.setMode(settings.themeMode);
    this.themeService.setCustomPrimary(settings.customPrimary);
    this.translationService.setLanguage(settings.language);
    this.notificationPreferencesService.set(settings.notifications);
  }

  private persistLocal(settings: UserSettingsModel): void {
    localStorage.setItem(this.key, JSON.stringify(settings));
  }

  private readLocal(): UserSettingsModel | null {
    const raw = localStorage.getItem(this.key);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<UserSettingsModel>;
      return this.mergeSettings(this.settings(), parsed);
    } catch {
      return null;
    }
  }

  private mergeSettings(
    base: UserSettingsModel,
    patch: Partial<UserSettingsModel> | undefined
  ): UserSettingsModel {
    return {
      themeMode: patch?.themeMode ?? base.themeMode,
      language: patch?.language ?? base.language,
      customPrimary: patch?.customPrimary ?? base.customPrimary,
      notifications: {
        realtime: patch?.notifications?.realtime ?? base.notifications.realtime,
        email: patch?.notifications?.email ?? base.notifications.email,
        sound: patch?.notifications?.sound ?? base.notifications.sound
      }
    };
  }
}
