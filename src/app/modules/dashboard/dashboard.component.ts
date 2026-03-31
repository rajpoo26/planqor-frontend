import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { WorkspaceAccessService } from '../../core/services/workspace-access.service';
import { AppPageHeaderComponent } from '../../shared/ui/components/app-page-header.component';
import {
  RecentProjectWidgetModel,
  RecentProjectsWidgetComponent
} from './widgets/recent-projects-widget.component';
import {
  WorkedOnIssueWidgetModel,
  WorkedOnWidgetComponent
} from './widgets/worked-on-widget.component';
import {
  AssignedIssueWidgetModel,
  AssignedIssuesWidgetComponent
} from './widgets/assigned-issues-widget.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    AppPageHeaderComponent,
    RecentProjectsWidgetComponent,
    WorkedOnWidgetComponent,
    AssignedIssuesWidgetComponent
  ],
  template: `
    <app-page-header title="For you" subtitle="Your personalized workspace dashboard" />

    <section class="empty-workspace" *ngIf="!workspace().hasOrganizationAccess">
      <h3>No organization access</h3>
      <p>Join an organization or create one to start using Planqor.</p>
      <div class="actions">
        <a class="action-btn" [routerLink]="['/organizations']">Join organization</a>
        <a class="action-btn action-btn--primary" [routerLink]="['/organizations']">Create organization</a>
      </div>
    </section>

    <section class="empty-workspace" *ngIf="workspace().hasOrganizationAccess && !workspace().hasProjects">
      <h3>No project access</h3>
      <p>You are in an organization, but no projects are assigned yet.</p>
      <div class="actions">
        <a class="action-btn action-btn--primary" [routerLink]="['/projects']">Open projects</a>
      </div>
    </section>

    <section class="widgets-grid">
      <div class="widget widget--recent">
        <app-recent-projects-widget [projects]="recentProjects()" />
      </div>
      <div class="widget">
        <app-worked-on-widget [issues]="workedOnIssues()" />
      </div>
      <div class="widget">
        <app-assigned-issues-widget [issues]="assignedIssues()" />
      </div>
    </section>
  `,
  styles: [
    `
      .widgets-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--space-3);
        align-items: start;
      }

      .widget--recent {
        grid-column: 1 / -1;
      }

      .empty-workspace {
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md);
        padding: var(--space-4);
        margin-bottom: var(--space-3);
        background: var(--surface-color);
      }

      .empty-workspace h3 {
        margin: 0 0 var(--space-2);
      }

      .empty-workspace p {
        margin: 0 0 var(--space-3);
        color: var(--muted-color);
      }

      .actions {
        display: flex;
        gap: var(--space-2);
        flex-wrap: wrap;
      }

      .action-btn {
        border: 1px solid var(--border-color);
        border-radius: var(--radius-sm);
        padding: 8px 12px;
        text-decoration: none;
        color: var(--text-color);
      }

      .action-btn--primary {
        background: var(--brand-color);
        color: #fff;
        border-color: var(--brand-color);
      }

      @media (max-width: 980px) {
        .widgets-grid {
          grid-template-columns: 1fr;
        }

        .widget--recent {
          grid-column: auto;
        }
      }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardComponent implements OnInit {
  readonly recentProjects = signal<RecentProjectWidgetModel[]>([]);
  readonly workedOnIssues = signal<WorkedOnIssueWidgetModel[]>([]);
  readonly assignedIssues = signal<AssignedIssueWidgetModel[]>([]);
  readonly workspace = signal<{ hasOrganizationAccess: boolean; hasProjects: boolean }>({
    hasOrganizationAccess: true,
    hasProjects: true
  });

  constructor(
    private readonly api: ApiService,
    private readonly workspaceAccess: WorkspaceAccessService,
    private readonly destroyRef: DestroyRef
  ) {}

  ngOnInit(): void {
    // Shared workspace stream avoids duplicate /users/me/workspace requests across header/sidebar/dashboard.
    this.workspaceAccess.workspaceState$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((state) => {
      this.workspace.set({
        hasOrganizationAccess: !!state?.hasOrganizationAccess,
        hasProjects: !!state?.hasProjects
      });
      if (!state?.hasOrganizationAccess || !state?.hasProjects) {
        this.recentProjects.set([]);
        this.workedOnIssues.set([]);
        this.assignedIssues.set([]);
        return;
      }
      this.loadWidgets();
    });
    this.workspaceAccess.ensureLoaded();
  }

  private loadWidgets(): void {
    this.api.get<RecentProjectWidgetModel[]>('/users/me/recent-projects').subscribe({
      next: (rows) => this.recentProjects.set(rows || []),
      error: () => this.recentProjects.set([])
    });
    this.api.get<WorkedOnIssueWidgetModel[]>('/users/me/recent-issues').subscribe({
      next: (rows) => this.workedOnIssues.set(rows || []),
      error: () => this.workedOnIssues.set([])
    });
    this.api.get<AssignedIssueWidgetModel[]>('/users/me/assigned-issues').subscribe({
      next: (rows) => this.assignedIssues.set(rows || []),
      error: () => this.assignedIssues.set([])
    });
  }
}
