import { CdkDragDrop, DragDropModule, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSidenavModule } from '@angular/material/sidenav';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { distinctUntilChanged, forkJoin, map } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { IssueDetailDrawerComponent } from '../../../shared/components/issue-detail-drawer.component';
import { IssueModel } from '../../../shared/models/issue.model';
import { SprintModel } from '../../../shared/models/sprint.model';
import { AppAvatarComponent } from '../../../shared/ui/components/app-avatar.component';
import { AppBadgeComponent } from '../../../shared/ui/components/app-badge.component';
import { AppPageHeaderComponent } from '../../../shared/ui/components/app-page-header.component';
import { UserDisplayPipe } from '../../../shared/pipes/user-display.pipe';

interface BurndownPoint {
  date: string;
  completed: number;
  remaining: number;
}

interface BurndownResponse {
  sprintId: string;
  totalIssues: number;
  startDate: string;
  endDate: string;
  points: BurndownPoint[];
}

Chart.register(...registerables);

@Component({
  selector: 'app-sprint-planning',
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    RouterLink,
    DragDropModule,
    MatButtonModule,
    MatIconModule,
    MatSidenavModule,
    AppPageHeaderComponent,
    AppAvatarComponent,
    AppBadgeComponent,
    UserDisplayPipe,
    IssueDetailDrawerComponent
  ],
  template: `
    <ng-container *ngIf="sprint() as s">
      <mat-drawer-container class="drawer-container" autosize>
        <mat-drawer-content>
          <app-page-header [title]="'SPRINTS.PLANNING.TITLE' | translate" [subtitle]="s.name">
            <button mat-stroked-button [routerLink]="['/sprint', s._id]">
              <mat-icon>arrow_back</mat-icon>
              {{ 'SPRINTS.PLANNING.BACK_TO_SPRINT' | translate }}
            </button>
          </app-page-header>

          <section class="burndown-card">
            <div class="burndown-header">
              <h3>{{ 'SPRINTS.PLANNING.BURNDOWN' | translate }}</h3>
              <span class="burndown-meta">
                {{ 'SPRINTS.PLANNING.TOTAL_ISSUES' | translate }}: {{ burndownTotal() }}
              </span>
            </div>
            <div class="burndown-canvas-wrap">
              <canvas #burndownCanvas></canvas>
            </div>
          </section>

          <section class="planning-grid">
            <div class="plan-column">
              <div class="column-header">
                <h4>{{ 'SPRINTS.PLANNING.BACKLOG' | translate }}</h4>
                <span>{{ backlogIssues().length }}</span>
              </div>

              <div
                class="issue-list"
                cdkDropList
                #backlogList="cdkDropList"
                [cdkDropListData]="backlogIssues()"
                [cdkDropListConnectedTo]="[sprintList]"
                (cdkDropListDropped)="dropToBacklog($event)"
              >
                <article class="issue-card" *ngFor="let issue of backlogIssues(); trackBy: trackIssue" cdkDrag (click)="openIssue(issue)">
                  <header class="issue-head">
                    <h5>{{ issue.title }}</h5>
                    <app-badge [label]="issue.status" [color]="statusColor(issue.status)" />
                  </header>
                  <div class="issue-meta">
                    <span *ngIf="issue.assignee">
                      <app-avatar [name]="issue.assignee | userDisplay" [size]="20" />
                      {{ issue.assignee | userDisplay }}
                    </span>
                    <span class="priority">{{ issue.priority }}</span>
                  </div>
                </article>
              </div>
            </div>

            <div class="plan-column">
              <div class="column-header">
                <h4>{{ 'SPRINTS.PLANNING.SPRINT' | translate }}</h4>
                <span>{{ sprintIssues().length }}</span>
              </div>

              <div
                class="issue-list"
                cdkDropList
                #sprintList="cdkDropList"
                [cdkDropListData]="sprintIssues()"
                [cdkDropListConnectedTo]="[backlogList]"
                (cdkDropListDropped)="dropToSprint($event)"
              >
                <article class="issue-card" *ngFor="let issue of sprintIssues(); trackBy: trackIssue" cdkDrag (click)="openIssue(issue)">
                  <header class="issue-head">
                    <h5>{{ issue.title }}</h5>
                    <button mat-icon-button type="button" (click)="removeIssue(issue); $event.stopPropagation()">
                      <mat-icon>remove_circle_outline</mat-icon>
                    </button>
                  </header>
                  <div class="issue-meta">
                    <span *ngIf="issue.assignee">
                      <app-avatar [name]="issue.assignee | userDisplay" [size]="20" />
                      {{ issue.assignee | userDisplay }}
                    </span>
                    <span class="priority">{{ issue.priority }}</span>
                  </div>
                </article>
              </div>
            </div>
          </section>
        </mat-drawer-content>

        <mat-drawer class="issue-drawer" position="end" mode="over" [opened]="isDrawerOpen" (closedStart)="closeIssueDrawer()">
          <app-issue-detail-drawer
            [issueId]="selectedIssueId"
            (close)="closeIssueDrawer()"
            (issueUpdated)="applyIssueUpdate($event)"
          />
        </mat-drawer>
      </mat-drawer-container>
    </ng-container>
  `,
  styles: [
    `
      .burndown-card {
        background: var(--surface-color);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md);
        padding: var(--space-4);
        margin-bottom: var(--space-4);
      }

      .drawer-container {
        background: transparent;
      }

      .issue-drawer {
        border-left: 1px solid var(--border-color);
      }

      .burndown-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: var(--space-3);
      }

      .burndown-header h3 {
        font-size: var(--font-md);
        font-weight: 600;
      }

      .burndown-meta {
        font-size: var(--font-xs);
        color: var(--muted-color);
      }

      .burndown-canvas-wrap {
        position: relative;
        height: 240px;
      }

      .planning-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--space-4);
      }

      @media (max-width: 900px) {
        .planning-grid {
          grid-template-columns: 1fr;
        }
      }

      .plan-column {
        background: var(--surface-color);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md);
        min-height: 420px;
        display: flex;
        flex-direction: column;
      }

      .column-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: var(--space-3) var(--space-4);
        border-bottom: 1px solid var(--border-color);
      }

      .column-header h4 {
        font-size: var(--font-sm);
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      .issue-list {
        padding: var(--space-3);
        display: flex;
        flex-direction: column;
        gap: var(--space-2);
        min-height: 260px;
        flex: 1;
      }

      .issue-card {
        background: #fff;
        border: 1px solid var(--border-color);
        border-radius: var(--radius-sm);
        padding: var(--space-2) var(--space-3);
        box-shadow: var(--shadow-xs);
      }

      .issue-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: var(--space-2);
      }

      .issue-head h5 {
        font-size: var(--font-sm);
        font-weight: 600;
      }

      .issue-meta {
        margin-top: var(--space-2);
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: var(--font-xs);
        color: var(--muted-color);
      }

      .issue-meta span {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .priority {
        font-weight: 600;
      }

      .cdk-drag-preview {
        box-shadow: var(--shadow-md);
        border-radius: var(--radius-sm);
      }

      .cdk-drag-placeholder {
        opacity: 0.4;
      }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SprintPlanningComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild('burndownCanvas') burndownCanvas?: ElementRef<HTMLCanvasElement>;

  readonly sprint = signal<SprintModel | null>(null);
  readonly backlogIssues = signal<IssueModel[]>([]);
  readonly sprintIssues = signal<IssueModel[]>([]);
  readonly burndown = signal<BurndownResponse | null>(null);
  readonly burndownTotal = signal(0);
  selectedIssueId: string | null = null;
  isDrawerOpen = false;

  private chart?: Chart<'line', number[], string>;
  private sprintId = '';

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        map((params) => params.get('id') || ''),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((sprintId) => {
        this.sprintId = sprintId;
        this.load();
      });
  }

  ngAfterViewInit(): void {
    this.renderBurndown();
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  dropToSprint(event: CdkDragDrop<IssueModel[]>) {
    if (event.previousContainer === event.container) {
      const next = [...this.sprintIssues()];
      moveItemInArray(next, event.previousIndex, event.currentIndex);
      this.sprintIssues.set(next);
      return;
    }

    const backlog = [...this.backlogIssues()];
    const sprint = [...this.sprintIssues()];
    transferArrayItem(backlog, sprint, event.previousIndex, event.currentIndex);
    this.backlogIssues.set(backlog);
    this.sprintIssues.set(sprint);

    const moved = sprint[event.currentIndex];
    const sprintId = this.sprint()?._id;
    if (!sprintId || !moved) return;

    this.api.post(`/sprints/${sprintId}/issues`, { issueIds: [moved._id] }).subscribe({
      next: () => this.loadBurndown(),
      error: () => this.load()
    });
  }

  dropToBacklog(event: CdkDragDrop<IssueModel[]>) {
    if (event.previousContainer === event.container) {
      const next = [...this.backlogIssues()];
      moveItemInArray(next, event.previousIndex, event.currentIndex);
      this.backlogIssues.set(next);
      return;
    }

    const sprint = [...this.sprintIssues()];
    const backlog = [...this.backlogIssues()];
    transferArrayItem(sprint, backlog, event.previousIndex, event.currentIndex);
    this.sprintIssues.set(sprint);
    this.backlogIssues.set(backlog);

    const moved = backlog[event.currentIndex];
    const sprintId = this.sprint()?._id;
    if (!sprintId || !moved) return;

    this.api.delete(`/sprints/${sprintId}/issues/${moved._id}`).subscribe({
      next: () => this.loadBurndown(),
      error: () => this.load()
    });
  }

  removeIssue(issue: IssueModel) {
    const sprintId = this.sprint()?._id;
    if (!sprintId) return;
    this.api.delete(`/sprints/${sprintId}/issues/${issue._id}`).subscribe(() => {
      this.sprintIssues.set(this.sprintIssues().filter((i) => i._id !== issue._id));
      this.backlogIssues.set([issue, ...this.backlogIssues()]);
      this.loadBurndown();
    });
  }

  trackIssue(_: number, issue: IssueModel) {
    return issue._id;
  }

  openIssue(issue: IssueModel) {
    this.selectedIssueId = issue._id;
    this.isDrawerOpen = true;
  }

  closeIssueDrawer() {
    this.isDrawerOpen = false;
  }

  applyIssueUpdate(updated: IssueModel) {
    this.backlogIssues.update((list) => list.map((issue) => (issue._id === updated._id ? updated : issue)));
    this.sprintIssues.update((list) => list.map((issue) => (issue._id === updated._id ? updated : issue)));
  }

  statusColor(status: string): 'blue' | 'amber' | 'green' | 'neutral' {
    if (status === 'TODO') return 'blue';
    if (status === 'IN_PROGRESS') return 'amber';
    if (status === 'DONE') return 'green';
    return 'neutral';
  }

  private load() {
    const sprintId = this.sprintId || this.route.snapshot.paramMap.get('id');
    if (!sprintId) {
      this.router.navigate(['/']);
      return;
    }

    this.api.get<SprintModel>(`/sprints/${sprintId}`).subscribe((sprint) => {
      this.sprint.set(sprint);
      forkJoin({
        backlog: this.api.get<IssueModel[]>(`/projects/${sprint.projectId}/backlog`),
        sprintIssues: this.api.get<IssueModel[]>('/issues', { sprintId }),
        burndown: this.api.get<BurndownResponse>(`/sprints/${sprintId}/burndown`)
      }).subscribe(({ backlog, sprintIssues, burndown }) => {
        this.backlogIssues.set(backlog || []);
        this.sprintIssues.set(sprintIssues || []);
        this.burndown.set(burndown);
        this.burndownTotal.set(burndown?.totalIssues || 0);
        this.renderBurndown();
      });
    });
  }

  private loadBurndown() {
    const sprintId = this.sprint()?._id;
    if (!sprintId) return;
    this.api.get<BurndownResponse>(`/sprints/${sprintId}/burndown`).subscribe((burndown) => {
      this.burndown.set(burndown);
      this.burndownTotal.set(burndown.totalIssues);
      this.renderBurndown();
    });
  }

  private renderBurndown() {
    const canvas = this.burndownCanvas?.nativeElement;
    const burndown = this.burndown();
    if (!canvas || !burndown) return;

    const labels = burndown.points.map((point) => point.date);
    const remaining = burndown.points.map((point) => point.remaining);
    const lastIndex = Math.max(labels.length - 1, 1);
    const ideal = labels.map((_, index) =>
      Math.max(0, Math.round(burndown.totalIssues - (burndown.totalIssues * index) / lastIndex))
    );

    this.chart?.destroy();
    const config: ChartConfiguration<'line', number[], string> = {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Remaining Issues',
            data: remaining,
            borderColor: '#0c66e4',
            backgroundColor: 'rgba(12, 102, 228, 0.12)',
            fill: true,
            tension: 0.25,
            pointRadius: 2
          },
          {
            label: 'Ideal',
            data: ideal,
            borderColor: '#7a869a',
            borderDash: [6, 4],
            tension: 0,
            pointRadius: 0,
            fill: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            ticks: {
              maxTicksLimit: 8
            }
          },
          y: {
            beginAtZero: true,
            suggestedMax: Math.max(1, burndown.totalIssues),
            ticks: { precision: 0, stepSize: 1 }
          }
        },
        plugins: {
          legend: { display: true, position: 'top' }
        }
      }
    };
    this.chart = new Chart(canvas, config);
  }
}
