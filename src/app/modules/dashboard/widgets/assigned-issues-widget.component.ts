import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppBadgeComponent } from '../../../shared/ui/components/app-badge.component';
import { AppCardComponent } from '../../../shared/ui/components/app-card.component';

export interface AssignedIssueWidgetModel {
  _id: string;
  issueId: string;
  title: string;
  projectName: string;
  status?: string;
}

@Component({
  selector: 'app-assigned-issues-widget',
  standalone: true,
  imports: [CommonModule, RouterLink, AppCardComponent, AppBadgeComponent],
  template: `
    <app-card title="Assigned to me">
      <div class="row" *ngFor="let issue of issues; trackBy: trackIssue">
        <div class="content">
          <small class="issue-id">{{ issue.issueId }}</small>
          <a class="issue-link" [routerLink]="['/issues', issue._id]">{{ issue.title }}</a>
          <small class="meta">{{ issue.projectName }}</small>
        </div>
        <app-badge [label]="issue.status || 'TODO'" [color]="statusColor(issue.status || 'TODO')" />
      </div>
      <p *ngIf="!issues.length" class="muted">No assigned issues.</p>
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
export class AssignedIssuesWidgetComponent {
  @Input() issues: AssignedIssueWidgetModel[] = [];

  statusColor(status: string): 'blue' | 'amber' | 'green' | 'neutral' {
    if (status === 'DONE') return 'green';
    if (status === 'IN_PROGRESS' || status === 'IN_REVIEW') return 'blue';
    return 'neutral';
  }

  trackIssue(_: number, issue: AssignedIssueWidgetModel): string {
    return issue._id;
  }
}
