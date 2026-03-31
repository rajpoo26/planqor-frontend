import { Component } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-toolbar',
  standalone: true,
  imports: [TranslateModule],
  template: `
    <header>
      <strong>Planqor</strong>
      <span>{{ 'APP.TAGLINE' | translate }}</span>
    </header>
  `
})
export class AppToolbarComponent {}
