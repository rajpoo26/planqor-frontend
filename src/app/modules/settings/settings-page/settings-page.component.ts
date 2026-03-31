import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTabsModule } from '@angular/material/tabs';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { ThemeMode } from '../../../core/services/theme.service';
import { Lang } from '../../../core/services/translation.service';
import { UserSettingsService } from '../../../core/services/user-settings.service';
import { AppCardComponent } from '../../../shared/ui/components/app-card.component';
import { AppPageHeaderComponent } from '../../../shared/ui/components/app-page-header.component';

@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TranslateModule,
    MatTabsModule,
    MatButtonToggleModule,
    MatSlideToggleModule,
    RouterLink,
    AppCardComponent,
    AppPageHeaderComponent
  ],
  template: `
    <app-page-header [title]="'SETTINGS.TITLE' | translate" [subtitle]="'SETTINGS.DESCRIPTION' | translate" />

    <mat-tab-group>
      <mat-tab [label]="'SETTINGS.TABS.PROFILE' | translate">
        <div class="tab-content">
          <app-card [title]="'SETTINGS.PROFILE.TITLE' | translate">
            <div class="profile-grid">
              <div class="profile-field">
                <label>{{ 'SETTINGS.PROFILE.NAME' | translate }}</label>
                <span>{{ profile.name || '—' }}</span>
              </div>
              <div class="profile-field">
                <label>{{ 'SETTINGS.PROFILE.EMAIL' | translate }}</label>
                <span>{{ profile.email || '—' }}</span>
              </div>
              <div class="profile-field">
                <label>{{ 'SETTINGS.PROFILE.ROLE' | translate }}</label>
                <span>{{ profile.role || '—' }}</span>
              </div>
            </div>
          </app-card>
        </div>
      </mat-tab>

      <mat-tab [label]="'SETTINGS.TABS.THEME' | translate">
        <div class="tab-content">
          <app-card [title]="'SETTINGS.THEME.TITLE' | translate" [subtitle]="'SETTINGS.THEME.DESCRIPTION' | translate">
            <mat-button-toggle-group [ngModel]="ss.settings().themeMode" (ngModelChange)="setTheme($event)">
              <mat-button-toggle value="light">{{ 'THEME.LIGHT' | translate }}</mat-button-toggle>
              <mat-button-toggle value="dark">{{ 'THEME.DARK' | translate }}</mat-button-toggle>
              <mat-button-toggle value="custom">{{ 'THEME.CUSTOM' | translate }}</mat-button-toggle>
            </mat-button-toggle-group>

            <div *ngIf="isCustom()" class="color-picker">
              <label for="cpc">{{ 'SETTINGS.THEME.PRIMARY' | translate }}</label>
              <input id="cpc" type="color" [ngModel]="ss.settings().customPrimary" (ngModelChange)="setCustomPrimary($event)" />
            </div>
          </app-card>
        </div>
      </mat-tab>

      <mat-tab [label]="'SETTINGS.TABS.LANGUAGE' | translate">
        <div class="tab-content">
          <app-card [title]="'SETTINGS.LANGUAGE.TITLE' | translate" [subtitle]="'SETTINGS.LANGUAGE.DESCRIPTION' | translate">
            <select [ngModel]="ss.settings().language" (ngModelChange)="setLanguage($event)" class="lang-select">
              <option value="en">{{ 'LANGUAGE.EN' | translate }}</option>
              <option value="es">{{ 'LANGUAGE.ES' | translate }}</option>
              <option value="fr">{{ 'LANGUAGE.FR' | translate }}</option>
            </select>
          </app-card>
        </div>
      </mat-tab>

      <mat-tab [label]="'SETTINGS.TABS.NOTIFICATIONS' | translate">
        <div class="tab-content">
          <app-card [title]="'SETTINGS.NOTIFICATIONS.TITLE' | translate" [subtitle]="'SETTINGS.NOTIFICATIONS.DESCRIPTION' | translate">
            <div class="toggle-stack">
              <mat-slide-toggle [ngModel]="ss.settings().notifications.realtime" (ngModelChange)="setNotif('realtime', $event)">
                {{ 'SETTINGS.NOTIFICATIONS.REALTIME' | translate }}
              </mat-slide-toggle>
              <mat-slide-toggle [ngModel]="ss.settings().notifications.email" (ngModelChange)="setNotif('email', $event)">
                {{ 'SETTINGS.NOTIFICATIONS.EMAIL' | translate }}
              </mat-slide-toggle>
              <mat-slide-toggle [ngModel]="ss.settings().notifications.sound" (ngModelChange)="setNotif('sound', $event)">
                {{ 'SETTINGS.NOTIFICATIONS.SOUND' | translate }}
              </mat-slide-toggle>
            </div>
          </app-card>
        </div>
      </mat-tab>

      <mat-tab label="Users" *ngIf="isAdmin">
        <div class="tab-content">
          <app-card title="User management" subtitle="Invite and manage organization members">
            <button mat-flat-button color="primary" routerLink="/settings/users">
              Open user management
            </button>
          </app-card>
        </div>
      </mat-tab>
    </mat-tab-group>
  `,
  styles: [
    `
      .tab-content {
        padding: var(--space-4) 0;
      }

      .profile-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: var(--space-4);
      }

      .profile-field {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .profile-field label {
        font-size: var(--font-xs);
        color: var(--muted-color);
        text-transform: uppercase;
        letter-spacing: 0.3px;
        font-weight: 600;
      }

      .profile-field span {
        font-size: var(--font-md);
      }

      .color-picker {
        margin-top: var(--space-4);
        display: flex;
        align-items: center;
        gap: var(--space-3);
      }

      .color-picker input[type='color'] {
        width: 36px;
        height: 28px;
        padding: 0;
        border: 1px solid var(--border-color);
        border-radius: var(--radius-xs);
        cursor: pointer;
      }

      .lang-select {
        max-width: 240px;
      }

      .toggle-stack {
        display: flex;
        flex-direction: column;
        gap: var(--space-3);
      }

      @media (max-width: 768px) {
        .profile-grid {
          grid-template-columns: 1fr;
        }
      }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SettingsPageComponent {
  readonly ss = inject(UserSettingsService);
  readonly isCustom = computed(() => this.ss.settings().themeMode === 'custom');
  readonly profile = JSON.parse(localStorage.getItem('user') || '{}') as {
    name?: string;
    email?: string;
    role?: string;
  };
  readonly isAdmin = (this.profile.role || '') === 'ADMIN';

  setTheme(themeMode: ThemeMode) { this.ss.update({ themeMode }).subscribe(); }
  setCustomPrimary(customPrimary: string) { this.ss.update({ customPrimary }).subscribe(); }
  setLanguage(language: Lang) { this.ss.update({ language }).subscribe(); }

  setNotif(key: 'realtime' | 'email' | 'sound', value: boolean) {
    const cur = this.ss.settings().notifications;
    this.ss.update({ notifications: { ...cur, [key]: value } }).subscribe();
  }
}
