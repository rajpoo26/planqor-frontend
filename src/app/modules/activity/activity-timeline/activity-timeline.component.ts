import { CommonModule } from '@angular/common';
import { Component, Input, OnInit, signal } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-activity-timeline',
  standalone: true,
  imports: [CommonModule, TranslateModule],
  template: `
    <h3>{{ 'ACTIVITY.TITLE' | translate }}</h3>
    <div *ngFor="let item of activities()">{{ item.action }} - {{ item.createdAt }}</div>
  `
})
export class ActivityTimelineComponent implements OnInit {
  @Input() projectId = '';
  readonly activities = signal<any[]>([]);

  constructor(private readonly api: ApiService) {}

  ngOnInit(): void {
    if (this.projectId) {
      this.api.get<any[]>(`/activities/project/${this.projectId}`).subscribe((data) => {
        this.activities.set(data);
      });
    }
  }
}
