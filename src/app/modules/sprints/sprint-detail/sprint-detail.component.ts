import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { distinctUntilChanged, filter, map } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import {
  SprintFormDialogComponent,
  SprintFormDialogData,
  SprintFormResult
} from '../../../shared/dialogs/sprint-form-dialog.component';
import { IssueModel } from '../../../shared/models/issue.model';
import { SprintModel } from '../../../shared/models/sprint.model';
import { AppAvatarComponent } from '../../../shared/ui/components/app-avatar.component';
import { AppBadgeComponent } from '../../../shared/ui/components/app-badge.component';
import { AppPageHeaderComponent } from '../../../shared/ui/components/app-page-header.component';
import { UserDisplayPipe } from '../../../shared/pipes/user-display.pipe';

@Component({
  selector: 'app-sprint-detail',
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatProgressBarModule,
    AppPageHeaderComponent,
    AppAvatarComponent,
    AppBadgeComponent,
    UserDisplayPipe
  ],
  template: `
    <ng-container *ngIf="sprint() as s">
      <app-page-header [title]="s.name">
        <button mat-stroked-button (click)="goBack()">
          <mat-icon>arrow_back</mat-icon> {{ 'SPRINTS.DETAIL.BACK' | translate }}
        </button>
        <button mat-stroked-button [routerLink]="['/sprint', s._id, 'planning']">
          <mat-icon>tune</mat-icon> {{ 'SPRINTS.DETAIL.PLAN' | translate }}
        </button>
        <button mat-flat-button color="primary" (click)="openEdit()" *ngIf="canManageSprints()">
          <mat-icon>edit</mat-icon> {{ 'SPRINTS.DETAIL.EDIT' | translate }}
        </button>
      </app-page-header>

      <div class="detail-grid">
        <!-- Metadata sidebar -->
        <aside class="meta-panel">
          <section class="meta-section">
            <h4>{{ 'SPRINTS.DETAIL.INFO' | translate }}</h4>
            <dl class="meta-list">
              <div class="meta-row">
                <dt>{{ 'SPRINTS.DETAIL.STATUS' | translate }}</dt>
                <dd><app-badge [label]="s.status" [color]="sprintStatusColor(s.status)" /></dd>
              </div>
              <div class="meta-row">
                <dt>{{ 'SPRINTS.DETAIL.START_DATE' | translate }}</dt>
                <dd>{{ s.startDate | date:'mediumDate' }}</dd>
              </div>
              <div class="meta-row">
                <dt>{{ 'SPRINTS.DETAIL.END_DATE' | translate }}</dt>
                <dd>{{ s.endDate | date:'mediumDate' }}</dd>
              </div>
              <div class="meta-row">
                <dt>{{ 'SPRINTS.DETAIL.DURATION' | translate }}</dt>
                <dd>{{ durationDays() }} {{ 'SPRINTS.DETAIL.DAYS' | translate }}</dd>
              </div>
            </dl>
          </section>

          <section class="meta-section">
            <h4>{{ 'SPRINTS.DETAIL.PROGRESS' | translate }}</h4>
            <div class="progress-block">
              <div class="progress-stats">
                <span class="progress-pct">{{ progressPct() }}%</span>
                <span class="progress-label">{{ doneCount() }}/{{ issues().length }} {{ 'SPRINTS.DETAIL.COMPLETED' | translate }}</span>
              </div>
              <mat-progress-bar mode="determinate" [value]="progressPct()" />
            </div>

            <div class="stat-grid">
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
            </div>
          </section>
        </aside>

        <!-- Issues table -->
        <main class="main-content">
          <section class="content-section">
            <h3 class="section-title">{{ 'SPRINTS.DETAIL.ISSUES_IN_SPRINT' | translate }} ({{ issues().length }})</h3>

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
                <p>{{ 'SPRINTS.DETAIL.NO_ISSUES' | translate }}</p>
              </div>
            </ng-template>
          </section>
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

    .progress-block {
      margin-bottom: var(--space-4);
    }

    .progress-stats {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin-bottom: var(--space-2);
    }

    .progress-pct {
      font-size: var(--font-xl);
      font-weight: 700;
    }

    .progress-label {
      font-size: var(--font-xs);
      color: var(--muted-color);
    }

    .stat-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: var(--space-2);
      text-align: center;
      margin-top: var(--space-3);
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

    .main-content { min-width: 0; }

    .content-section {
      background: var(--surface-color);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      padding: var(--space-4);
    }

    .section-title {
      font-size: var(--font-sm);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted-color);
      margin-bottom: var(--space-3);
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

    .issue-row:hover { background: var(--hover-bg); }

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
export class SprintDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  readonly sprint = signal<SprintModel | null>(null);
  readonly issues = signal<IssueModel[]>([]);

  readonly todoCount = signal(0);
  readonly inProgressCount = signal(0);
  readonly doneCount = signal(0);
  readonly progressPct = signal(0);
  readonly durationDays = signal(0);

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        map((params) => params.get('id') || ''),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((id) => {
        if (!id) return;
        this.load(id);
      });
  }

  goBack() {
    const s = this.sprint();
    if (s) {
      this.router.navigate(['/sprints', s.projectId]);
    } else {
      this.router.navigate(['/']);
    }
  }

  openEdit() {
    const s = this.sprint();
    if (!s) return;
    const ref = this.dialog.open(SprintFormDialogComponent, {
      data: { sprint: s } as SprintFormDialogData
    });
    ref.afterClosed().pipe(filter(Boolean)).subscribe((result: SprintFormResult) => {
      this.api.patch(`/sprints/${s._id}`, result).subscribe(() => this.load(s._id));
    });
  }

  sprintStatusColor(s: string): 'blue' | 'green' | 'amber' | 'neutral' {
    if (s === 'ACTIVE') return 'blue';
    if (s === 'COMPLETED') return 'green';
    return 'neutral';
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

  canManageSprints(): boolean {
    const raw = localStorage.getItem('user');
    if (!raw) return false;
    try {
      const user = JSON.parse(raw) as { role?: string };
      return user.role === 'ADMIN' || user.role === 'MANAGER';
    } catch {
      return false;
    }
  }

  private load(id: string) {
    this.api.get<SprintModel>(`/sprints/${id}`).subscribe(sprint => {
      this.sprint.set(sprint);

      const start = new Date(sprint.startDate || Date.now()).getTime();
      const end = new Date(sprint.endDate || Date.now()).getTime();
      this.durationDays.set(Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24))));

      this.api.get<IssueModel[]>('/issues', { sprintId: id }).subscribe(issues => {
        const list = issues || [];
        this.issues.set(list);
        const todo = list.filter(i => i.status === 'TODO').length;
        const inProg = list.filter(i => i.status === 'IN_PROGRESS').length;
        const done = list.filter(i => i.status === 'DONE').length;
        this.todoCount.set(todo);
        this.inProgressCount.set(inProg);
        this.doneCount.set(done);
        this.progressPct.set(list.length > 0 ? Math.round((done / list.length) * 100) : 0);
      });
    });
  }
}
