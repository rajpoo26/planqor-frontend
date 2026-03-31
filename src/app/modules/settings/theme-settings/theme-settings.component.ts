import { CommonModule } from '@angular/common';
import { Component, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { TranslateModule } from '@ngx-translate/core';
import { ThemeMode, ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-theme-settings',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    TranslateModule
  ],
  template: `
    <h2>{{ 'SETTINGS.THEME.TITLE' | translate }}</h2>
    <p>{{ 'SETTINGS.THEME.DESCRIPTION' | translate }}</p>
    <div class="theme-settings">
      <mat-button-toggle-group
        [ngModel]="themeService.mode()"
        (ngModelChange)="setTheme($event)"
        aria-label="Theme mode"
      >
        <mat-button-toggle value="light">{{ 'THEME.LIGHT' | translate }}</mat-button-toggle>
        <mat-button-toggle value="dark">{{ 'THEME.DARK' | translate }}</mat-button-toggle>
        <mat-button-toggle value="custom">{{ 'THEME.CUSTOM' | translate }}</mat-button-toggle>
      </mat-button-toggle-group>
    </div>

    <div *ngIf="isCustom()">
      <label for="primaryColor">{{ 'SETTINGS.THEME.PRIMARY' | translate }}</label>
      <input
        id="primaryColor"
        type="color"
        [ngModel]="themeService.customPrimary()"
        (ngModelChange)="themeService.setCustomPrimary($event)"
      />
    </div>

    <div class="theme-actions">
      <button mat-stroked-button type="button" (click)="themeService.toggleMode()">
        {{ 'SETTINGS.THEME.TOGGLE' | translate }}
      </button>
    </div>
  `
})
export class ThemeSettingsComponent {
  readonly isCustom = computed(() => this.themeService.mode() === 'custom');

  constructor(public readonly themeService: ThemeService) {}

  setTheme(mode: ThemeMode): void {
    this.themeService.setMode(mode);
  }
}
