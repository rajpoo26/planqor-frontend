import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCardComponent } from '../../../shared/ui/components/app-card.component';

export interface WorkedOnIssueWidgetModel {
  _id: string;
  issueId: string;
  title: string;
  projectName: string;
  updatedAt?: string;
}

@Component({
  selector: 'app-worked-on-widget',
  standalone: true,
  imports: [CommonModule, RouterLink, AppCardComponent],
  template: `
    <app-card title="Worked on">
      <div class="row" *ngFor="let issue of issues; trackBy: trackIssue">
        <div class="content">
          <small class="issue-id">{{ issue.issueId }}</small>
          <a class="issue-link" [routerLink]="['/issues', issue._id]">{{ issue.title }}</a>
          <small class="meta">{{ issue.projectName }}</small>
        </div>
        <small class="meta">{{ issue.updatedAt ? (issue.updatedAt | date: 'short') : '—' }}</small>
      </div>
      <p *ngIf="!issues.length" class="muted">No recently worked issues.</p>
    </app-card>
  `,
  styles: [`
    .row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: var(--space-2);
      padding: var(--space-2) 0;
      border-bottom: 1px solid var(--border-color);
    }
    .content {
      min-width: 0;
      flex: 1;
    }
    .row:last-child {
      border-bottom: none;
    }
    a {
      display: block;
      color: var(--text-color);
      font-size: var(--font-sm);
      margin: 2px 0;
    }
    .issue-link {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    a:hover { color: var(--brand-color); }
    .issue-id {
      color: var(--muted-color);
      font-size: var(--font-xs);
      font-weight: 700;
      letter-spacing: 0.04em;
    }
    .meta {
      color: var(--muted-color);
      font-size: var(--font-xs);
    }
    .muted {
      color: var(--muted-color);
      font-size: var(--font-sm);
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WorkedOnWidgetComponent {
  @Input() issues: WorkedOnIssueWidgetModel[] = [];

  trackIssue(_: number, issue: WorkedOnIssueWidgetModel): string {
    return issue._id;
  }
}
