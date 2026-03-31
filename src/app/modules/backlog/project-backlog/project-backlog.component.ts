import {
  CdkDragDrop,
  DragDropModule,
  moveItemInArray,
  transferArrayItem
} from '@angular/cdk/drag-drop';
import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { EMPTY, distinctUntilChanged, filter, forkJoin, map, merge } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { ProjectContextService } from '../../../core/services/project-context.service';
import { IssueModel, IssueStatus, IssueType } from '../../../shared/models/issue.model';
import { SprintBoardState, SprintModel, SprintStatus } from '../../../shared/models/sprint.model';
import { UserDisplayPipe } from '../../../shared/pipes/user-display.pipe';
import { AppAvatarComponent } from '../../../shared/ui/components/app-avatar.component';
import { AppPageHeaderComponent } from '../../../shared/ui/components/app-page-header.component';
import { IssueService } from '../../issues/issue.service';

interface SprintSection {
  sprint: SprintModel;
  issues: IssueModel[];
  collapsed: boolean;
}

@Component({
  selector: 'app-project-backlog',
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    DragDropModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatDialogModule,
    MatProgressBarModule,
    MatTooltipModule,
    AppPageHeaderComponent,
    AppAvatarComponent,
    UserDisplayPipe
  ],
  template: `
    <app-page-header
      [title]="'Backlog'"
      [subtitle]="projectName() ? projectName() + ' backlog' : 'Plan and prioritize your work'"
    />

    @if (loading()) {
      <mat-progress-bar mode="indeterminate"></mat-progress-bar>
    }

    <div class="backlog-container" *ngIf="!loading()">

      <!-- Sprint Sections -->
      <ng-container *ngFor="let section of sprintSections(); let i = index; trackBy: trackSprintSection">
        <section class="sprint-section" [class.sprint-section--active]="section.sprint.status === 'active'">

          <header class="sprint-header" (click)="toggleSprintCollapse(section.sprint._id)">
            <div class="sprint-header__left">
              <mat-icon class="collapse-icon">
                {{ section.collapsed ? 'chevron_right' : 'expand_more' }}
              </mat-icon>
              <span class="sprint-name">{{ section.sprint.name }}</span>
              <span class="sprint-dates">
                {{ formatDate(section.sprint.startDate) }} &ndash; {{ formatDate(section.sprint.endDate) }}
              </span>
              <span class="sprint-count">({{ section.issues.length }} issues)</span>
            </div>

            <div class="sprint-header__right" (click)="$event.stopPropagation()">
              <div class="status-summary" *ngIf="section.issues.length">
                <span class="status-dot status-dot--todo" [matTooltip]="countByStatus(section.issues, 'TODO') + ' To Do'">
                  {{ countByStatus(section.issues, 'TODO') }}
                </span>
                <span class="status-dot status-dot--progress" [matTooltip]="countByStatus(section.issues, 'IN_PROGRESS') + ' In Progress'">
                  {{ countByStatus(section.issues, 'IN_PROGRESS') }}
                </span>
                <span class="status-dot status-dot--done" [matTooltip]="countByStatus(section.issues, 'DONE') + ' Done'">
                  {{ countByStatus(section.issues, 'DONE') }}
                </span>
              </div>

              @if (section.sprint.status === 'upcoming') {
                <button mat-stroked-button class="sprint-action-btn" (click)="startSprint(section.sprint)" [disabled]="!canStartSprint(section.sprint)">
                  Start sprint
                </button>
              }
              @if (section.sprint.status === 'active') {
                <button mat-stroked-button class="sprint-action-btn sprint-action-btn--complete"
                  (click)="completeSprint(section.sprint)">
                  Complete sprint
                </button>
              }
            </div>
          </header>

          <div
            *ngIf="!section.collapsed"
            class="issue-drop-list"
            cdkDropList
            [id]="'sprint-' + section.sprint._id"
            [cdkDropListData]="section.issues"
            [cdkDropListConnectedTo]="allDropListIds()"
            (cdkDropListDropped)="onDrop($event, 'sprint', section.sprint._id)"
          >
            <div
              class="issue-row"
              *ngFor="let issue of section.issues; trackBy: trackIssue"
              cdkDrag
              [cdkDragData]="issue"
              cdkDragPreviewContainer="global"
            >
              <mat-icon class="drag-handle" cdkDragHandle>drag_indicator</mat-icon>
              <mat-icon class="type-icon" [class]="'type-icon--' + issue.type.toLowerCase()">
                {{ typeIcon(issue.type) }}
              </mat-icon>
              <span class="issue-key" (click)="navigateToIssue(issue)">{{ issueKey(issue) }}</span>
              <span class="issue-title" (click)="navigateToIssue(issue)">{{ issue.title }}</span>
              <span class="issue-priority" [class]="'priority--' + normalizePriority(issue.priority)">
                <mat-icon>{{ priorityIcon(issue.priority) }}</mat-icon>
              </span>
              <span class="issue-status" [class]="'status--' + issue.status.toLowerCase().replace('_', '-')">
                {{ statusLabel(issue.status) }}
              </span>
              <span class="carry-forward-pill" *ngIf="(issue.carryForwardCount || 0) > 0"
                [matTooltip]="'Carried forward ' + issue.carryForwardCount + ' time(s)'">
                CF {{ issue.carryForwardCount }}
              </span>
              <span class="issue-assignee" *ngIf="issue.assignee">
                <app-avatar [name]="issue.assignee | userDisplay" [size]="20" />
              </span>
            </div>

            <div class="empty-sprint" *ngIf="!section.issues.length">
              <span>Plan a sprint by dragging issues from the backlog</span>
            </div>
          </div>
        </section>
      </ng-container>

      <!-- Backlog Section -->
      <section class="sprint-section sprint-section--backlog">
        <header class="sprint-header" (click)="backlogCollapsed.set(!backlogCollapsed())">
          <div class="sprint-header__left">
            <mat-icon class="collapse-icon">
              {{ backlogCollapsed() ? 'chevron_right' : 'expand_more' }}
            </mat-icon>
            <span class="sprint-name">Backlog</span>
            <span class="sprint-count">({{ backlogIssues().length }} issues)</span>
          </div>
          <div class="sprint-header__right" (click)="$event.stopPropagation()">
            <span class="sprint-count">Auto-managed by sprint settings</span>
          </div>
        </header>

        <div
          *ngIf="!backlogCollapsed()"
          class="issue-drop-list"
          cdkDropList
          id="backlog-list"
          [cdkDropListData]="backlogIssues()"
          [cdkDropListConnectedTo]="allDropListIds()"
          (cdkDropListDropped)="onDrop($event, 'backlog', '')"
        >
          <div
            class="issue-row"
            *ngFor="let issue of backlogIssues(); trackBy: trackIssue"
            cdkDrag
            [cdkDragData]="issue"
            cdkDragPreviewContainer="global"
          >
            <mat-icon class="drag-handle" cdkDragHandle>drag_indicator</mat-icon>
            <mat-icon class="type-icon" [class]="'type-icon--' + issue.type.toLowerCase()">
              {{ typeIcon(issue.type) }}
            </mat-icon>
            <span class="issue-key" (click)="navigateToIssue(issue)">{{ issueKey(issue) }}</span>
            <span class="issue-title" (click)="navigateToIssue(issue)">{{ issue.title }}</span>
            <span class="issue-priority" [class]="'priority--' + normalizePriority(issue.priority)">
              <mat-icon>{{ priorityIcon(issue.priority) }}</mat-icon>
            </span>
            <span class="issue-status" [class]="'status--' + issue.status.toLowerCase().replace('_', '-')">
              {{ statusLabel(issue.status) }}
            </span>
            <span class="carry-forward-pill" *ngIf="(issue.carryForwardCount || 0) > 0"
              [matTooltip]="'Carried forward ' + issue.carryForwardCount + ' time(s)'">
              CF {{ issue.carryForwardCount }}
            </span>
            <span class="issue-assignee" *ngIf="issue.assignee">
              <app-avatar [name]="issue.assignee | userDisplay" [size]="20" />
            </span>
          </div>

          <div class="empty-sprint" *ngIf="!backlogIssues().length">
            <span>Your backlog is empty</span>
          </div>
        </div>
      </section>
    </div>
  `,
  styles: [`
    :host { display: block; }

    .backlog-container {
      display: flex;
      flex-direction: column;
      gap: 0;
    }

    .sprint-section {
      border: 1px solid var(--border-color, #dfe1e6);
      border-radius: 3px;
      margin-bottom: 12px;
      background: #fff;
    }

    .sprint-section--active {
      border-left: 3px solid var(--brand-color, #0052cc);
    }

    .sprint-section--backlog {
      border-left: 3px solid var(--muted-color, #97a0af);
    }

    .sprint-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 12px;
      cursor: pointer;
      user-select: none;
      background: color-mix(in srgb, var(--surface-color, #f4f5f7) 50%, transparent);
      min-height: 44px;
      gap: 8px;
    }

    .sprint-header:hover {
      background: color-mix(in srgb, var(--surface-color, #f4f5f7) 80%, transparent);
    }

    .sprint-header__left {
      display: flex;
      align-items: center;
      gap: 6px;
      flex: 1;
      min-width: 0;
    }

    .sprint-header__right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .collapse-icon {
      font-size: 20px;
      width: 20px;
      height: 20px;
      color: var(--muted-color, #97a0af);
    }

    .sprint-name {
      font-weight: 600;
      font-size: 13px;
      color: var(--text-color, #172b4d);
      white-space: nowrap;
    }

    .sprint-dates {
      font-size: 12px;
      color: var(--muted-color, #97a0af);
      white-space: nowrap;
    }

    .sprint-count {
      font-size: 12px;
      color: var(--muted-color, #97a0af);
      white-space: nowrap;
    }

    .status-summary {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .status-dot {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 22px;
      height: 22px;
      border-radius: 3px;
      font-size: 11px;
      font-weight: 600;
      padding: 0 4px;
      color: #fff;
    }

    .status-dot--todo { background: #4c9aff; }
    .status-dot--progress { background: #ffab00; color: #172b4d; }
    .status-dot--done { background: #36b37e; }

    .sprint-action-btn {
      font-size: 12px;
      line-height: 28px;
      height: 28px;
      padding: 0 12px;
      border-radius: 3px;
    }

    .sprint-action-btn--complete {
      color: var(--brand-color, #0052cc);
      border-color: var(--brand-color, #0052cc);
    }

    .sprint-menu-btn {
      width: 28px;
      height: 28px;
      line-height: 28px;
    }

    .sprint-menu-btn mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }

    /* Issue rows */
    .issue-drop-list {
      min-height: 40px;
      border-top: 1px solid var(--border-color, #dfe1e6);
    }

    .issue-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 12px 6px 8px;
      border-bottom: 1px solid color-mix(in srgb, var(--border-color, #dfe1e6) 50%, transparent);
      font-size: 13px;
      cursor: default;
      transition: background 80ms ease;
    }

    .issue-row:hover {
      background: color-mix(in srgb, var(--brand-color, #0052cc) 4%, transparent);
    }

    .issue-row:last-child {
      border-bottom: none;
    }

    .drag-handle {
      cursor: grab;
      color: var(--muted-color, #97a0af);
      font-size: 18px;
      width: 18px;
      height: 18px;
      flex-shrink: 0;
      opacity: 0;
      transition: opacity 100ms ease;
    }

    .issue-row:hover .drag-handle {
      opacity: 1;
    }

    .type-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
      flex-shrink: 0;
    }

    .type-icon--bug { color: #e5493a; }
    .type-icon--task { color: #4bade8; }
    .type-icon--story { color: #36b37e; }
    .type-icon--epic { color: #6554c0; }

    .issue-key {
      font-size: 12px;
      color: var(--muted-color, #97a0af);
      white-space: nowrap;
      cursor: pointer;
      flex-shrink: 0;
      min-width: 60px;
    }

    .issue-key:hover {
      color: var(--brand-color, #0052cc);
      text-decoration: underline;
    }

    .issue-title {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: var(--text-color, #172b4d);
      cursor: pointer;
    }

    .issue-title:hover {
      color: var(--brand-color, #0052cc);
    }

    .issue-priority {
      flex-shrink: 0;
      display: flex;
      align-items: center;
    }

    .issue-priority mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
    }

    .priority--highest mat-icon,
    .priority--high mat-icon { color: #e5493a; }
    .priority--medium mat-icon { color: #ffab00; }
    .priority--low mat-icon,
    .priority--lowest mat-icon { color: #4c9aff; }

    .issue-status {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      padding: 2px 6px;
      border-radius: 3px;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .status--todo { background: #deebff; color: #0747a6; }
    .status--in-progress { background: #fff0b3; color: #172b4d; }
    .status--in-review { background: #e3fcef; color: #006644; }
    .status--done { background: #e3fcef; color: #006644; }

    .carry-forward-pill {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.2px;
      color: #5e4db2;
      background: #efe8ff;
      border: 1px solid #d6cbff;
      border-radius: 10px;
      padding: 2px 7px;
      line-height: 1.3;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .issue-assignee {
      flex-shrink: 0;
    }

    .empty-sprint {
      padding: 20px 16px;
      text-align: center;
      color: var(--muted-color, #97a0af);
      font-size: 13px;
      border: 2px dashed color-mix(in srgb, var(--border-color, #dfe1e6) 60%, transparent);
      margin: 8px;
      border-radius: 3px;
    }

    /* CDK drag overrides */
    .cdk-drag-preview .issue-row,
    .cdk-drag-preview {
      box-shadow: 0 4px 12px rgba(9, 30, 66, 0.15), 0 0 1px rgba(9, 30, 66, 0.31);
      border-radius: 3px;
      background: #fff;
    }

    .cdk-drag-placeholder {
      opacity: 0;
      border: 2px dashed var(--brand-color, #0052cc);
      border-radius: 3px;
      background: color-mix(in srgb, var(--brand-color, #0052cc) 5%, transparent);
    }

    .cdk-drop-list-dragging .issue-row:not(.cdk-drag-placeholder) {
      transition: transform 200ms cubic-bezier(0, 0, 0.2, 1);
    }

    .cdk-drop-list-receiving {
      background: color-mix(in srgb, var(--brand-color, #0052cc) 3%, transparent);
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProjectBacklogComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  private readonly projectContext = inject(ProjectContextService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly issueService = inject(IssueService);

  readonly loading = signal(true);
  readonly projectName = signal('');
  readonly sprintSections = signal<SprintSection[]>([]);
  readonly backlogIssues = signal<IssueModel[]>([]);
  readonly backlogCollapsed = signal(false);

  private projectId = '';
  private projectKey = '';

  ngOnInit(): void {
    const ownParam$ = this.route.paramMap.pipe(map((p) => p.get('projectId') || ''));
    const parentParam$ = this.route.parent
      ? this.route.parent.paramMap.pipe(map((p) => p.get('projectId') || ''))
      : EMPTY;

    merge(ownParam$, parentParam$)
      .pipe(
        filter((id) => !!id && id !== 'default'),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((projectId) => this.loadProject(projectId));

    this.projectContext.currentProject$
      .pipe(
        filter((id) => !!id && id !== 'default'),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((projectId) => {
        if (projectId && projectId !== this.projectId) {
          this.loadProject(projectId);
        }
      });
  }

  trackSprintSection(_: number, section: SprintSection): string {
    return section.sprint._id;
  }

  trackIssue(_: number, issue: IssueModel): string {
    return issue._id;
  }

  allDropListIds(): string[] {
    const ids = this.sprintSections()
      .filter((s) => !s.collapsed)
      .map((s) => 'sprint-' + s.sprint._id);
    if (!this.backlogCollapsed()) ids.push('backlog-list');
    return ids;
  }

  toggleSprintCollapse(sprintId: string): void {
    this.sprintSections.update((sections) =>
      sections.map((s) =>
        s.sprint._id === sprintId ? { ...s, collapsed: !s.collapsed } : s
      )
    );
  }

  countByStatus(issues: IssueModel[], status: string): number {
    return issues.filter((i) => i.status === status).length;
  }

  onDrop(event: CdkDragDrop<IssueModel[]>, targetType: 'sprint' | 'backlog', targetId: string): void {
    if (event.previousContainer === event.container) {
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
      this.cdr.markForCheck();
      if (targetType === 'backlog') {
        const moved = event.container.data[event.currentIndex];
        if (moved?._id) {
          this.api.patch(`/issues/${moved._id}/reorder`, { position: event.currentIndex }).subscribe({
            error: () => this.reload()
          });
        }
      }
      return;
    }

    const issue = event.previousContainer.data[event.previousIndex];
    transferArrayItem(
      event.previousContainer.data,
      event.container.data,
      event.previousIndex,
      event.currentIndex
    );
    this.cdr.markForCheck();

    const prevContainerId = event.previousContainer.id;
    const prevSprintId = prevContainerId.startsWith('sprint-')
      ? prevContainerId.replace('sprint-', '')
      : null;

    if (targetType === 'sprint') {
      this.issueService.moveIssue(issue._id, targetId, event.currentIndex).subscribe({
        error: () => this.reload()
      });
    } else {
      this.issueService.moveToBacklog(issue._id, event.currentIndex).subscribe({
        error: () => this.reload()
      });
    }
  }

  startSprint(sprint: SprintModel): void {
    this.api.post<SprintModel>(`/sprints/${sprint._id}/start`, {}).subscribe({
      next: () => this.reload(),
      error: (err) => {
        alert(err?.error?.message || 'Failed to start sprint');
      }
    });
  }

  completeSprint(sprint: SprintModel): void {
    this.api.patch(`/sprints/${sprint._id}/complete`, {}).subscribe({
      next: () => this.reload(),
      error: (err) => alert(err?.error?.message || 'Failed to complete sprint')
    });
  }

  navigateToIssue(issue: IssueModel): void {
    this.router.navigate(['/issues', issue._id]);
  }

  issueKey(issue: IssueModel): string {
    if (issue.issueKey) {
      return issue.issueKey;
    }
    if (this.projectKey) {
      return this.projectKey + '-' + (issue.position ?? 0);
    }
    return issue._id.slice(-6).toUpperCase();
  }

  typeIcon(type: IssueType): string {
    switch (type) {
      case 'BUG': return 'bug_report';
      case 'STORY': return 'auto_stories';
      case 'EPIC': return 'bolt';
      default: return 'task_alt';
    }
  }

  priorityIcon(priority: string): string {
    const p = this.normalizePriority(priority);
    if (p === 'highest' || p === 'high') return 'arrow_upward';
    if (p === 'medium') return 'drag_handle';
    return 'arrow_downward';
  }

  normalizePriority(priority: string): string {
    return (priority || 'medium').toLowerCase().replace(/\s+/g, '');
  }

  statusLabel(status: IssueStatus): string {
    return status.replace(/_/g, ' ');
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
  }

  private loadProject(projectId: string): void {
    if (projectId === this.projectId && this.sprintSections().length + this.backlogIssues().length > 0) return;
    this.projectId = projectId;
    this.loading.set(true);
    this.reload();
  }

  private reload(): void {
    if (!this.projectId) return;

    forkJoin({
      project: this.api.get<any>(`/projects/${this.projectId}`),
      sprintState: this.api.get<SprintBoardState>(`/projects/${this.projectId}/sprints`),
      backlog: this.api.get<IssueModel[]>(`/projects/${this.projectId}/backlog`),
      allIssues: this.api.get<IssueModel[]>('/issues', { projectId: this.projectId })
    }).subscribe({
      next: ({ project, sprintState, backlog, allIssues }) => {
        this.projectName.set(project?.name || '');
        if (project?.key) this.projectKey = project.key;

        const issuesWithSprint = (allIssues || []).filter((i) => !!i.sprintId);
        const sprintIssueMap = new Map<string, IssueModel[]>();
        for (const issue of issuesWithSprint) {
          const list = sprintIssueMap.get(issue.sprintId!) || [];
          list.push(issue);
          sprintIssueMap.set(issue.sprintId!, list);
        }

        const sortedSprints = this.sortSprints([
          ...(sprintState?.active ? [sprintState.active] : []),
          ...(sprintState?.upcoming || [])
        ]);
        const sections: SprintSection[] = sortedSprints.map((sprint) => ({
          sprint,
          issues: (sprintIssueMap.get(sprint._id) || []).sort((a, b) => a.position - b.position),
          collapsed: sprint.status === 'completed'
        }));

        this.sprintSections.set(sections);
        this.backlogIssues.set(
          (backlog || []).sort((a, b) => a.position - b.position)
        );
        this.loading.set(false);
        this.cdr.markForCheck();
      },
      error: () => {
        this.loading.set(false);
        this.cdr.markForCheck();
      }
    });
  }

  private sortSprints(sprints: SprintModel[]): SprintModel[] {
    const order: Record<string, number> = { active: 0, upcoming: 1, completed: 2 };
    return sprints.sort((a, b) => {
      const statusDiff = (order[a.status] ?? 9) - (order[b.status] ?? 9);
      if (statusDiff !== 0) return statusDiff;
      return new Date(a.startDate || 0).getTime() - new Date(b.startDate || 0).getTime();
    });
  }

  canStartSprint(sprint: SprintModel): boolean {
    if (sprint.status !== 'upcoming') return false;
    const firstUpcoming = this.sprintSections().find((s) => s.sprint.status === 'upcoming')?.sprint;
    return firstUpcoming?._id === sprint._id;
  }
}
