import { Injectable, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

export type Lang = 'en' | 'es' | 'fr';

@Injectable({ providedIn: 'root' })
export class TranslationService {
  private readonly key = 'planqor.language';
  readonly language = signal<Lang>('en');
  readonly supported: Lang[] = ['en', 'es', 'fr'];

  constructor(private readonly translate: TranslateService) {
    this.translate.addLangs(this.supported);
  }

  init(): void {
    const stored = localStorage.getItem(this.key) as Lang | null;
    const browser = (this.translate.getBrowserLang() || 'en') as Lang;
    const lang = stored && this.supported.includes(stored) ? stored : this.pick(browser);
    this.setLanguage(lang);
  }

  setLanguage(lang: Lang): void {
    this.language.set(lang);
    localStorage.setItem(this.key, lang);
    this.translate.use(lang);
  }

  private pick(lang: Lang): Lang {
    return this.supported.includes(lang) ? lang : 'en';
  }
}
