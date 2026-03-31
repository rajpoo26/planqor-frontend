import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { filter, forkJoin } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import {
  ProjectFormDialogComponent,
  ProjectFormDialogData,
  ProjectFormResult
} from '../../../shared/dialogs/project-form-dialog.component';
import { ActivityModel } from '../../../shared/models/activity.model';
import { IssueModel } from '../../../shared/models/issue.model';
import { ProjectModel } from '../../../shared/models/project.model';
import { AppAvatarComponent } from '../../../shared/ui/components/app-avatar.component';
import { AppBadgeComponent } from '../../../shared/ui/components/app-badge.component';
import { AppPageHeaderComponent } from '../../../shared/ui/components/app-page-header.component';
import { UserDisplayPipe } from '../../../shared/pipes/user-display.pipe';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatTabsModule,
    AppPageHeaderComponent,
    AppAvatarComponent,
    AppBadgeComponent,
    UserDisplayPipe
  ],
  template: `
    <ng-container *ngIf="project() as p">
      <app-page-header [title]="p.name" [subtitle]="p.description || ''">
        <button mat-stroked-button routerLink="/projects">
          <mat-icon>arrow_back</mat-icon> {{ 'PROJECTS.DETAIL.BACK' | translate }}
        </button>
        <button mat-flat-button color="primary" (click)="openEdit()">
          <mat-icon>edit</mat-icon> {{ 'PROJECTS.DETAIL.EDIT' | translate }}
        </button>
      </app-page-header>

      <div class="detail-grid">
        <!-- Metadata sidebar -->
        <aside class="meta-panel">
          <section class="meta-section">
            <h4>{{ 'PROJECTS.DETAIL.INFO' | translate }}</h4>
            <dl class="meta-list">
              <div class="meta-row">
                <dt>{{ 'PROJECTS.DETAIL.OWNER' | translate }}</dt>
                <dd>
                  <app-avatar [name]="p.owner | userDisplay" [size]="20" />
                  <span>{{ p.owner | userDisplay }}</span>
                </dd>
              </div>
              <div class="meta-row">
                <dt>{{ 'PROJECTS.DETAIL.CREATED' | translate }}</dt>
                <dd>{{ p.createdAt | date:'mediumDate' }}</dd>
              </div>
              <div class="meta-row">
                <dt>{{ 'PROJECTS.DETAIL.ISSUES_TOTAL' | translate }}</dt>
                <dd>{{ issues().length }}</dd>
              </div>
            </dl>
          </section>

          <section class="meta-section">
            <h4>{{ 'PROJECTS.DETAIL.MEMBERS' | translate }} ({{ p.members.length }})</h4>
            <ul class="member-list">
              <li *ngFor="let m of p.members">
                <app-avatar [name]="m | userDisplay" [size]="24" />
                <span>{{ m | userDisplay }}</span>
              </li>
            </ul>
            <p *ngIf="!p.members.length" class="empty-text">{{ 'PROJECTS.DETAIL.NO_MEMBERS' | translate }}</p>
          </section>

          <section class="meta-section stat-grid">
            <div class="stat-card">
              <span class="stat-val">{{ todoCount() }}</span>
              <span class="stat-label">{{ 'ISSUES.STATUS.TODO' | translate }}</span>
            </div>
            <div class="stat-card">
              <span class="stat-val">{{ inProgressCount() }}</span>
              <span class="stat-label">{{ 'ISSUES.STATUS.IN_PROGRESS' | translate }}</span>
            </div>
            <div class="stat-card">
              <span class="stat-val">{{ doneCount() }}</span>
              <span class="stat-label">{{ 'ISSUES.STATUS.DONE' | translate }}</span>
            </div>
          </section>
        </aside>

        <!-- Main content -->
        <main class="main-content">
          <mat-tab-group>
            <mat-tab [label]="'PROJECTS.DETAIL.TAB_ISSUES' | translate">
              <div class="tab-body">
                <table class="issue-table" *ngIf="issues().length; else noIssues">
                  <thead>
                    <tr>
                      <th>{{ 'ISSUES.TABLE.TITLE' | translate }}</th>
                      <th>{{ 'ISSUES.TABLE.STATUS' | translate }}</th>
                      <th>{{ 'ISSUES.TABLE.PRIORITY' | translate }}</th>
                      <th>{{ 'ISSUES.TABLE.ASSIGNEE' | translate }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr *ngFor="let i of issues(); trackBy: trackIssue" class="issue-row" [routerLink]="['/issues', i._id]">
                      <td class="issue-title">{{ i.title }}</td>
                      <td><app-badge [label]="i.status" [color]="statusColor(i.status)" /></td>
                      <td>
                        <mat-icon class="priority-icon" [class]="'priority--' + i.priority">{{ priorityIcon(i.priority) }}</mat-icon>
                        {{ i.priority }}
                      </td>
                      <td>
                        <span class="assignee-cell" *ngIf="i.assignee">
                          <app-avatar [name]="i.assignee | userDisplay" [size]="20" />
                          {{ i.assignee | userDisplay }}
                        </span>
                        <span class="muted" *ngIf="!i.assignee">—</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
                <ng-template #noIssues>
                  <div class="empty-tab">
                    <mat-icon>assignment</mat-icon>
                    <p>{{ 'PROJECTS.DETAIL.NO_ISSUES' | translate }}</p>
                  </div>
                </ng-template>
              </div>
            </mat-tab>

            <mat-tab [label]="'PROJECTS.DETAIL.TAB_ACTIVITY' | translate">
              <div class="tab-body">
                <ul class="activity-list" *ngIf="activities().length; else noActivity">
                  <li *ngFor="let a of activities()" class="activity-item">
                    <div class="activity-dot"></div>
                    <div class="activity-body">
                      <strong>{{ a.performedBy | userDisplay }}</strong>
                      <span class="activity-action">{{ a.action }}</span>
                      <span *ngIf="a.entityType" class="activity-entity">{{ a.entityType }}</span>
                    </div>
                    <time class="activity-time">{{ a.createdAt | date:'short' }}</time>
                  </li>
                </ul>
                <ng-template #noActivity>
                  <div class="empty-tab">
                    <mat-icon>history</mat-icon>
                    <p>{{ 'PROJECTS.DETAIL.NO_ACTIVITY' | translate }}</p>
                  </div>
                </ng-template>
              </div>
            </mat-tab>
          </mat-tab-group>
        </main>
      </div>
    </ng-container>
  `,
  styles: [`
    .detail-grid {
      display: grid;
      grid-template-columns: 280px 1fr;
      gap: var(--space-5);
    }

    @media (max-width: 768px) {
      .detail-grid { grid-template-columns: 1fr; }
    }

    .meta-panel {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .meta-section {
      background: var(--surface-color);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      padding: var(--space-4);
    }

    .meta-section h4 {
      font-size: var(--font-sm);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted-color);
      margin-bottom: var(--space-3);
    }

    .meta-list { margin: 0; }

    .meta-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: var(--space-2) 0;
      border-bottom: 1px solid var(--border-color);
    }

    .meta-row:last-child { border-bottom: none; }

    .meta-row dt {
      font-size: var(--font-sm);
      color: var(--muted-color);
    }

    .meta-row dd {
      display: flex;
      align-items: center;
      gap: var(--space-1);
      font-size: var(--font-sm);
      font-weight: 500;
    }

    .member-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .member-list li {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      font-size: var(--font-sm);
    }

    .empty-text {
      font-size: var(--font-sm);
      color: var(--muted-color);
    }

    .stat-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: var(--space-2);
      text-align: center;
    }

    .stat-card {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .stat-val {
      font-size: var(--font-xl);
      font-weight: 700;
    }

    .stat-label {
      font-size: var(--font-xs);
      color: var(--muted-color);
    }

    .main-content {
      min-width: 0;
    }

    .tab-body {
      padding: var(--space-4) 0;
    }

    .issue-table {
      width: 100%;
      border-collapse: collapse;
    }

    .issue-table th {
      text-align: left;
      font-size: var(--font-xs);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted-color);
      padding: var(--space-2) var(--space-3);
      border-bottom: 2px solid var(--border-color);
    }

    .issue-row {
      cursor: pointer;
      transition: background 80ms ease;
    }

    .issue-row:hover {
      background: var(--hover-bg);
    }

    .issue-row td {
      padding: var(--space-2) var(--space-3);
      font-size: var(--font-sm);
      border-bottom: 1px solid var(--border-color);
      white-space: nowrap;
    }

    .issue-title {
      white-space: normal !important;
      font-weight: 500;
    }

    .priority-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
      vertical-align: middle;
      margin-right: 2px;
    }

    .priority--HIGH, .priority--HIGHEST { color: #bf2600; }
    .priority--MEDIUM { color: #974f0c; }
    .priority--LOW, .priority--LOWEST { color: #006644; }

    .assignee-cell {
      display: inline-flex;
      align-items: center;
      gap: var(--space-1);
    }

    .muted { color: var(--muted-color); }

    .activity-list {
      list-style: none;
      padding: 0;
      margin: 0;
      position: relative;
    }

    .activity-list::before {
      content: '';
      position: absolute;
      left: 5px;
      top: 0;
      bottom: 0;
      width: 2px;
      background: var(--border-color);
    }

    .activity-item {
      display: flex;
      align-items: flex-start;
      gap: var(--space-3);
      padding: var(--space-2) 0;
      position: relative;
    }

    .activity-dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: var(--brand-color);
      flex-shrink: 0;
      margin-top: 3px;
      z-index: 1;
    }

    .activity-body {
      flex: 1;
      font-size: var(--font-sm);
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }

    .activity-action { color: var(--muted-color); }
    .activity-entity { font-weight: 500; }

    .activity-time {
      font-size: var(--font-xs);
      color: var(--muted-color);
      white-space: nowrap;
    }

    .empty-tab {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-8) 0;
      color: var(--muted-color);
    }

    .empty-tab mat-icon { font-size: 48px; width: 48px; height: 48px; opacity: 0.4; }
    .empty-tab p { font-size: var(--font-sm); }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProjectDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  private readonly dialog = inject(MatDialog);

  readonly project = signal<ProjectModel | null>(null);
  readonly issues = signal<IssueModel[]>([]);
  readonly activities = signal<ActivityModel[]>([]);

  readonly todoCount = signal(0);
  readonly inProgressCount = signal(0);
  readonly doneCount = signal(0);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.load(id);
  }

  openEdit() {
    const p = this.project();
    if (!p) return;
    const ref = this.dialog.open(ProjectFormDialogComponent, {
      data: { project: p } as ProjectFormDialogData
    });
    ref.afterClosed().pipe(filter(Boolean)).subscribe((result: ProjectFormResult) => {
      this.api.patch(`/projects/${p._id}`, result).subscribe(() => this.load(p._id));
    });
  }

  statusColor(s: string): 'blue' | 'green' | 'amber' | 'neutral' {
    if (s === 'DONE') return 'green';
    if (s === 'IN_PROGRESS') return 'blue';
    return 'neutral';
  }

  priorityIcon(p: string): string {
    if (p === 'HIGH' || p === 'HIGHEST') return 'arrow_upward';
    if (p === 'LOW' || p === 'LOWEST') return 'arrow_downward';
    return 'drag_handle';
  }

  trackIssue(_: number, i: IssueModel) { return i._id; }

  private load(id: string) {
    forkJoin({
      project: this.api.get<ProjectModel>(`/projects/${id}`),
      issues: this.api.get<IssueModel[]>('/issues', { projectId: id }),
      activities: this.api.get<ActivityModel[]>(`/activities/entity/${id}`)
    }).subscribe(({ project, issues, activities }) => {
      this.project.set(project);
      const issueList = issues || [];
      this.issues.set(issueList);
      this.activities.set(activities || []);
      this.todoCount.set(issueList.filter(i => i.status === 'TODO').length);
      this.inProgressCount.set(issueList.filter(i => i.status === 'IN_PROGRESS').length);
      this.doneCount.set(issueList.filter(i => i.status === 'DONE').length);
    });
  }
}
