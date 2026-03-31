import { Component } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-org-list',
  standalone: true,
  imports: [TranslateModule],
  template: `<h3>{{ 'ORGANIZATIONS.TITLE' | translate }}</h3>`
})
export class OrgListComponent {}
