import { Injectable, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark' | 'custom';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly key = 'planqor.theme';
  private readonly customPrimaryKey = 'planqor.theme.customPrimary';
  readonly mode = signal<ThemeMode>('light');
  readonly customPrimary = signal<string>('#6c5ce7');

  init(): void {
    const storedMode = localStorage.getItem(this.key) as ThemeMode | null;
    const storedPrimary = localStorage.getItem(this.customPrimaryKey);
    if (storedMode && ['light', 'dark', 'custom'].includes(storedMode)) {
      this.mode.set(storedMode);
    }
    if (storedPrimary) this.customPrimary.set(storedPrimary);
    this.applyTheme();
  }

  setMode(mode: ThemeMode): void {
    this.mode.set(mode);
    localStorage.setItem(this.key, mode);
    this.applyTheme();
  }

  toggleMode(): void {
    const next = this.mode() === 'dark' ? 'light' : 'dark';
    this.setMode(next);
  }

  setCustomPrimary(color: string): void {
    if (!/^#([0-9a-fA-F]{6})$/.test(color)) return;
    this.customPrimary.set(color);
    localStorage.setItem(this.customPrimaryKey, color);
    this.applyTheme();
  }

  private applyTheme(): void {
    const body = document.body;
    body.classList.remove('theme-light', 'theme-dark', 'theme-custom');
    body.classList.add(`theme-${this.mode()}`);
    body.style.setProperty('--custom-primary', this.customPrimary());
  }
}
