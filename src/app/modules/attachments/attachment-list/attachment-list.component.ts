import { Component } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-attachment-list',
  standalone: true,
  imports: [TranslateModule],
  template: `<h3>{{ 'ATTACHMENTS.TITLE' | translate }}</h3>`
})
export class AttachmentListComponent {}
