import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { TranslationService } from '../../../core/services/translation.service';

@Component({
  selector: 'app-language-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule],
  template: `
    <h2>{{ 'SETTINGS.LANGUAGE.TITLE' | translate }}</h2>
    <p>{{ 'SETTINGS.LANGUAGE.DESCRIPTION' | translate }}</p>
    <select
      [ngModel]="translationService.language()"
      (ngModelChange)="translationService.setLanguage($event)"
    >
      <option value="en">{{ 'LANGUAGE.EN' | translate }}</option>
      <option value="es">{{ 'LANGUAGE.ES' | translate }}</option>
      <option value="fr">{{ 'LANGUAGE.FR' | translate }}</option>
    </select>
  `
})
export class LanguageSettingsComponent {
  constructor(public readonly translationService: TranslationService) {}
}
