import { CdkDragDrop, CdkDragEnd, CdkDragStart, DragDropModule } from '@angular/cdk/drag-drop';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSidenavModule } from '@angular/material/sidenav';
import { ActivatedRoute } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { EMPTY, distinctUntilChanged, filter, map, merge } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { BoardStoreService } from '../../../core/services/board-store.service';
import { ProjectContextService } from '../../../core/services/project-context.service';
import { SocketService } from '../../../core/services/socket.service';
import { IssueDetailDrawerComponent } from '../../../shared/components/issue-detail-drawer.component';
import { AppAvatarComponent } from '../../../shared/ui/components/app-avatar.component';
import { AppEmptyStateComponent } from '../../../shared/ui/components/app-empty-state.component';
import { AppPageHeaderComponent } from '../../../shared/ui/components/app-page-header.component';
import { AppTagComponent } from '../../../shared/ui/components/app-tag.component';
import { IssueModel, IssueStatus } from '../../../shared/models/issue.model';
import { ProjectModel } from '../../../shared/models/project.model';
import { SprintBoardState, SprintModel } from '../../../shared/models/sprint.model';
import { UserDisplayPipe } from '../../../shared/pipes/user-display.pipe';

interface OrgMember {
  _id: string;
  name: string;
  email: string;
}

@Component({
  selector: 'app-kanban-board',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DragDropModule,
    TranslateModule,
    MatButtonModule,
    MatSidenavModule,
    MatIconModule,
    AppAvatarComponent,
    AppEmptyStateComponent,
    AppTagComponent,
    UserDisplayPipe,
    AppPageHeaderComponent,
    IssueDetailDrawerComponent
  ],
  template: `
    <mat-drawer-container class="drawer-container" autosize>
      <mat-drawer-content>
        <app-page-header
          [title]="'BOARD.TITLE' | translate"
          [subtitle]="activeSprintName() ? activeSprintName() : ('BOARD.SUBTITLE' | translate)"
        />
        <section class="board-filter-bar">
          <div class="board-search">
            <mat-icon>search</mat-icon>
            <input
              type="text"
              placeholder="Search board"
              [ngModel]="searchText()"
              (ngModelChange)="onSearchChanged($event)"
            />
          </div>

          <div class="assignee-filter" title="Assignees">
            <button
              type="button"
              class="assignee-chip"
              [class.assignee-chip--active]="!selectedAssigneeIds().length"
              (click)="toggleAssigneeFilter('')"
            >
              All
            </button>
            <button
              type="button"
              class="assignee-chip"
              *ngFor="let member of assigneeOptions(); trackBy: trackMember"
              [class.assignee-chip--active]="selectedAssigneeIds().includes(member._id)"
              (click)="toggleAssigneeFilter(member._id)"
            >
              <app-avatar [name]="member.name" [size]="20" />
            </button>
          </div>

          <select class="filter-select" [ngModel]="selectedStatus()" (ngModelChange)="onStatusFilterChanged($event)" aria-label="Status filter">
            <option value="">All status</option>
            <option *ngFor="let col of columns()" [ngValue]="col.status">{{ statusLabel(col.status) }}</option>
          </select>
          <select class="filter-select" [ngModel]="selectedPriority()" (ngModelChange)="onPriorityFilterChanged($event)" aria-label="Priority filter">
            <option value="">All priority</option>
            <option *ngFor="let option of priorityOptions" [ngValue]="option">{{ option }}</option>
          </select>
          <select class="filter-select" [ngModel]="groupBy()" (ngModelChange)="onGroupChanged($event)" aria-label="Group by">
            <option value="status">Group: Status</option>
            <option value="assignee">Group: Assignee</option>
          </select>
        </section>

        <div class="board-state" *ngIf="store.loading()">
          <div class="board-scroll">
            <div class="board-columns">
                <div class="board-column skeleton-col" *ngFor="let col of columns()">
                <div class="skeleton skeleton-title"></div>
                <div class="skeleton skeleton-input"></div>
                <div class="skeleton skeleton-card" *ngFor="let _ of skeletonRows"></div>
              </div>
            </div>
          </div>
        </div>

        <div class="board-state board-state--error" *ngIf="!store.loading() && store.error()">
          <app-empty-state icon="error_outline" [message]="store.error() || 'Unable to load board'" />
          <button mat-flat-button color="primary" (click)="reloadBoard()">Retry</button>
        </div>

        <div class="board-state" *ngIf="!store.loading() && !store.error() && store.isEmpty()">
          <app-empty-state icon="view_kanban" message="No issues in this board yet. Add one to get started." />
        </div>

        <div class="board-scroll" *ngIf="!store.loading() && !store.error() && !store.isEmpty()">
          <div class="board-columns" cdkDropListGroup>
            <div class="board-column" *ngFor="let col of columns(); trackBy: trackByStatus">
              <div class="col-header">
                <div class="col-title">
                  <span class="col-name">{{ col.label | translate }}</span>
                  <span class="col-count">{{ issuesFor(col.status).length }}</span>
                </div>
                <button
                  *ngIf="canEditBoard()"
                  mat-icon-button
                  class="quick-add-toggle"
                  [attr.aria-label]="'Quick add in ' + col.status"
                  (click)="focusQuickAdd(col.status)"
                >
                  <mat-icon>add</mat-icon>
                </button>
              </div>
              <form class="quick-add" *ngIf="canEditBoard()" (submit)="quickAddIssue(col.status, $event)">
                <input
                  [id]="'quick-add-' + col.status"
                  class="quick-add-input"
                  [placeholder]="'Add issue in ' + (col.label | translate)"
                  [(ngModel)]="quickAddDraft[col.status]"
                  [ngModelOptions]="{ standalone: true }"
                />
                <button
                  mat-stroked-button
                  type="submit"
                  [disabled]="creatingStatuses().has(col.status) || !(quickAddDraft[col.status] || '').trim()"
                >
                  Add
                </button>
              </form>
              <div
                cdkDropList
                class="board-list"
                [id]="col.status"
                  [cdkDropListData]="issuesFor(col.status)"
                [cdkDropListDisabled]="!canEditBoard()"
                (cdkDropListDropped)="drop($event, col.status)"
              >
                <div
                  *ngFor="let issue of issuesFor(col.status); trackBy: trackByIssueId"
                  class="issue-card"
                  [class.issue-card--dragging]="draggingIssueId() === issue._id"
                  cdkDrag
                  cdkDragPreviewContainer="parent"
                  [cdkDragData]="issue"
                  [cdkDragStartDelay]="dragDelay"
                  (cdkDragStarted)="onDragStarted($event)"
                  (cdkDragEnded)="onDragEnded($event)"
                  (click)="openIssue(issue)"
                >
                  <div class="ic-top">
                    <span class="ic-id">{{ issueDisplayKey(issue) }}</span>
                    <span class="ic-priority-badge" [class]="'ic-priority-badge--' + normalizePriority(issue.priority)">
                      <mat-icon class="ic-priority-icon">{{ priorityIcon(issue.priority) }}</mat-icon>
                      {{ issue.priority || 'MEDIUM' }}
                    </span>
                  </div>
                  <div class="ic-title">{{ issue.title }}</div>
                  <div class="ic-labels" *ngIf="issue.labels?.length">
                    <app-tag *ngFor="let l of issue.labels" [label]="l" />
                  </div>
                  <div class="ic-footer">
                    <div class="ic-avatars">
                      <app-avatar [name]="(issue.reporter | userDisplay) || 'R'" [size]="20" />
                      <app-avatar [name]="(issue.assignee | userDisplay) || 'U'" [size]="20" />
                    </div>
                    <span class="ic-assignee">{{ issue.assignee | userDisplay }}</span>
                  </div>

                  <ng-template cdkDragPreview [matchSize]="true">
                    <div class="issue-card issue-card--preview">
                      <div class="ic-top">
                        <span class="ic-id">{{ issueDisplayKey(issue) }}</span>
                        <span class="ic-priority-badge" [class]="'ic-priority-badge--' + normalizePriority(issue.priority)">
                          <mat-icon class="ic-priority-icon">{{ priorityIcon(issue.priority) }}</mat-icon>
                          {{ issue.priority || 'MEDIUM' }}
                        </span>
                      </div>
                      <div class="ic-title">{{ issue.title }}</div>
                      <div class="ic-labels" *ngIf="issue.labels?.length">
                        <app-tag *ngFor="let l of issue.labels" [label]="l" />
                      </div>
                      <div class="ic-footer">
                        <div class="ic-avatars">
                          <app-avatar [name]="(issue.reporter | userDisplay) || 'R'" [size]="20" />
                          <app-avatar [name]="(issue.assignee | userDisplay) || 'U'" [size]="20" />
                        </div>
                        <span class="ic-assignee">{{ issue.assignee | userDisplay }}</span>
                      </div>
                    </div>
                  </ng-template>

                  <ng-template cdkDragPlaceholder>
                    <div class="issue-card issue-card--placeholder"></div>
                  </ng-template>
                </div>
              </div>
            </div>
          </div>
        </div>
      </mat-drawer-content>

      <mat-drawer class="issue-drawer" position="end" mode="over" [opened]="isDrawerOpen" (closedStart)="closeIssueDrawer()">
        <app-issue-detail-drawer
          [issueId]="selectedIssueId"
          (close)="closeIssueDrawer()"
          (issueUpdated)="handleIssueUpdated($event)"
        />
      </mat-drawer>
    </mat-drawer-container>
  `,
  styles: [
    `
      .board-state { margin-top: var(--space-2); }

      .board-filter-bar {
        display: flex;
        flex-wrap: nowrap;
        align-items: center;
        gap: var(--space-2);
        margin: var(--space-2) 0;
        padding: var(--space-2);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md);
        background: var(--surface-color);
        overflow-x: auto;
        overflow-y: hidden;
      }

      .board-search {
        display: flex;
        align-items: center;
        gap: 6px;
        width: 280px;
        min-width: 280px;
        border: 1px solid var(--border-color);
        border-radius: var(--radius-sm);
        background: var(--surface-color-elevated);
        padding: 4px 8px;
      }

      .board-search input {
        border: 0;
        background: transparent;
        color: var(--text-color);
        width: 100%;
        font-size: var(--font-sm);
        outline: none;
      }

      .board-search mat-icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
        color: var(--muted-color);
      }

      .assignee-filter {
        display: flex;
        align-items: center;
        gap: 4px;
        padding-right: 2px;
        max-width: 220px;
        overflow-x: auto;
        overflow-y: hidden;
      }

      .assignee-chip {
        border: 1px solid var(--border-color);
        background: var(--surface-color-elevated);
        border-radius: 999px;
        padding: 4px 8px;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        min-height: 28px;
      }

      .assignee-chip--active {
        border-color: color-mix(in srgb, var(--brand-color) 40%, var(--border-color));
        background: color-mix(in srgb, var(--brand-color) 14%, transparent);
      }

      .filter-select {
        margin: 0;
        width: 156px;
        min-width: 156px;
        padding: 6px 8px;
        font-size: var(--font-sm);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-sm);
        background: var(--surface-color-elevated);
      }

      @media (max-width: 900px) {
        .board-search { width: 220px; min-width: 220px; }
      }

      .board-state--error {
        display: flex;
        flex-direction: column;
        gap: var(--space-2);
      }

      .board-scroll {
        overflow-x: auto;
        padding-bottom: var(--space-2);
        scroll-behavior: smooth;
      }

      .board-columns {
        display: flex;
        gap: var(--space-2);
        align-items: flex-start;
        min-width: max-content;
      }

      .board-column {
        width: 320px;
        min-width: 320px;
        animation: fade-in-up 180ms ease both;
      }

      .col-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--space-1);
        padding: var(--space-1);
        margin-bottom: var(--space-1);
      }

      .col-title {
        display: inline-flex;
        align-items: center;
        gap: var(--space-2);
      }

      .col-name {
        text-transform: uppercase;
        font-size: var(--font-xs);
        font-weight: 700;
        color: var(--muted-color);
        letter-spacing: 0.5px;
      }

      .drawer-container { background: transparent; }
      .issue-drawer { border-left: 1px solid var(--border-color); }

      .col-count {
        background: var(--border-color);
        color: var(--muted-color);
        border-radius: 10px;
        padding: 0 6px;
        font-size: 0.6875rem;
        font-weight: 600;
        line-height: 1.6;
      }

      .quick-add {
        display: flex;
        gap: var(--space-1);
        align-items: center;
        margin-bottom: var(--space-2);
      }

      .quick-add-input {
        margin: 0;
        font-size: var(--font-sm);
        padding: 6px 8px;
      }

      .quick-add-toggle { width: 28px; height: 28px; }
      .quick-add-toggle mat-icon { font-size: 18px; width: 18px; height: 18px; }

      .issue-card {
        cursor: grab;
        transition: box-shadow 120ms ease, border-color 120ms ease, background 120ms ease;
        user-select: none;
      }

      .issue-card:hover {
        box-shadow: var(--shadow-sm);
        border-color: color-mix(in srgb, var(--brand-color) 26%, var(--border-color));
      }

      .issue-card:active {
        cursor: grabbing;
      }

      .issue-card--dragging {
        opacity: 0.35;
        transform: scale(0.995);
      }

      .ic-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--space-2);
        margin-bottom: var(--space-2);
      }

      .ic-id { color: var(--muted-color); font-size: var(--font-xs); font-weight: 600; }

      .ic-priority-badge {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        font-size: 0.6875rem;
        font-weight: 700;
        border-radius: 12px;
        padding: 2px 8px;
      }

      .ic-priority-badge--highest,
      .ic-priority-badge--high {
        color: var(--brand-danger, var(--brand-color));
        background: color-mix(in srgb, var(--brand-danger, var(--brand-color)) 16%, transparent);
      }

      .ic-priority-badge--medium {
        color: var(--brand-warning, var(--brand-color));
        background: color-mix(in srgb, var(--brand-warning, var(--brand-color)) 16%, transparent);
      }

      .ic-priority-badge--low,
      .ic-priority-badge--lowest {
        color: var(--brand-success, var(--brand-color));
        background: color-mix(in srgb, var(--brand-success, var(--brand-color)) 16%, transparent);
      }

      .ic-title {
        font-size: var(--font-md);
        font-weight: 600;
        margin-bottom: var(--space-2);
        line-height: 1.45;
        letter-spacing: 0.01em;
      }

      .ic-labels { display: flex; gap: 4px; flex-wrap: wrap; margin-bottom: var(--space-2); }
      .ic-labels app-tag { filter: saturate(1.1); }

      .ic-footer { display: flex; align-items: center; justify-content: space-between; }

      .ic-avatars { display: inline-flex; align-items: center; }
      .ic-avatars app-avatar { margin-right: -4px; border: 2px solid var(--surface-color); }
      .ic-priority-icon { font-size: 14px; width: 14px; height: 14px; }
      .ic-assignee { color: var(--muted-color); font-size: var(--font-xs); font-weight: 500; }

      .issue-card--preview {
        box-shadow: 0 8px 20px rgba(9, 30, 66, 0.24);
        border-color: color-mix(in srgb, var(--brand-color) 35%, var(--border-color));
        animation: none !important;
      }

      .issue-card--placeholder {
        min-height: 96px;
        background: color-mix(in srgb, var(--brand-color) 5%, transparent);
        border: 2px dashed color-mix(in srgb, var(--brand-color) 40%, var(--border-color));
        box-shadow: none;
      }

      .skeleton-col { background: var(--surface-color-elevated); }

      .skeleton {
        border-radius: var(--radius-sm);
        background: linear-gradient(
          90deg,
          color-mix(in srgb, var(--border-color) 72%, transparent) 25%,
          color-mix(in srgb, var(--surface-color) 80%, transparent) 37%,
          color-mix(in srgb, var(--border-color) 72%, transparent) 63%
        );
        background-size: 400% 100%;
        animation: skeleton-shimmer 1.4s ease infinite;
      }

      .skeleton-title { height: 18px; width: 44%; margin: var(--space-1) 0 var(--space-2); }
      .skeleton-input { height: 34px; margin-bottom: var(--space-2); }
      .skeleton-card { height: 150px; margin-bottom: var(--space-2); }

      @keyframes fade-in-up {
        from { opacity: 0; transform: translateY(4px); }
        to { opacity: 1; transform: translateY(0); }
      }

      @keyframes skeleton-shimmer {
        0% { background-position: 100% 50%; }
        100% { background-position: 0 50%; }
      }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class KanbanBoardComponent implements OnInit {
  readonly columns = signal<{ status: IssueStatus; label: string }[]>([
    { status: 'TODO', label: 'ISSUES.STATUS.TODO' },
    { status: 'IN_PROGRESS', label: 'ISSUES.STATUS.IN_PROGRESS' },
    { status: 'IN_REVIEW', label: 'ISSUES.STATUS.IN_REVIEW' },
    { status: 'DONE', label: 'ISSUES.STATUS.DONE' }
  ]);
  readonly dragDelay = { touch: 120, mouse: 0 };
  readonly skeletonRows = [1, 2, 3];
  readonly quickAddDraft: Record<string, string> = {};
  readonly priorityOptions = ['HIGHEST', 'HIGH', 'MEDIUM', 'LOW', 'LOWEST'];
  readonly members = signal<OrgMember[]>([]);
  readonly searchText = signal('');
  readonly selectedAssigneeIds = signal<string[]>([]);
  readonly selectedPriority = signal('');
  readonly selectedStatus = signal('');
  readonly groupBy = signal<'status' | 'assignee'>('status');
  readonly creatingStatuses = signal(new Set<string>());
  readonly draggingIssueId = signal<string | null>(null);

  selectedIssueId: string | null = null;
  isDrawerOpen = false;
  readonly activeSprintName = signal('');

  private activeSprintId = '';
  private projectMemberIds = new Set<string>();
  private projectId = '';
  private readonly userRole: string;

  constructor(
    private readonly api: ApiService,
    private readonly route: ActivatedRoute,
    private readonly socket: SocketService,
    private readonly projectContext: ProjectContextService,
    readonly store: BoardStoreService,
    private readonly destroyRef: DestroyRef
  ) {
    try {
      this.userRole = (JSON.parse(localStorage.getItem('user') || '{}') as { role?: string }).role || 'VIEWER';
    } catch {
      this.userRole = 'VIEWER';
    }
  }

  ngOnInit() {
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
      .subscribe((projectId) => this.handleProjectIdChange(projectId));

    this.projectContext.currentProject$
      .pipe(
        filter((id) => !!id && id !== 'default'),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((projectId) => this.handleProjectIdChange(projectId));

    this.socket.on<IssueModel>('issue_moved').pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((issue) => this.store.applyIssue(issue));
    this.socket.on<IssueModel>('issue_updated').pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((issue) => this.store.applyIssue(issue));
    this.socket.on<IssueModel>('issue_created').pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((issue) => this.store.applyIssue(issue));
  }

  drop(event: CdkDragDrop<IssueModel[]>, targetStatus: IssueStatus) {
    const issue = event.item.data as IssueModel;
    if (issue.status === targetStatus && event.previousIndex === event.currentIndex) return;

    const snapshot = { ...issue };
    this.store.moveOptimistic(issue, targetStatus, event.currentIndex);

    this.api.patch<IssueModel>(`/issues/${issue._id}/move`, { status: targetStatus, position: event.currentIndex }).subscribe({
      next: (moved) => {
        this.store.applyIssue(moved);
      },
      error: () => this.store.rollbackMove(snapshot)
    });
  }

  reloadBoard(): void {
    if (!this.projectId) return;
    this.store.load(this.projectId, this.buildFilters());
  }

  trackByStatus(_: number, col: { status: IssueStatus }) { return col.status; }
  trackByIssueId(_: number, issue: IssueModel) { return issue._id; }
  trackMember(_: number, member: OrgMember) { return member._id; }

  openIssue(issue: IssueModel) {
    this.selectedIssueId = issue._id;
    this.isDrawerOpen = true;
  }

  closeIssueDrawer() { this.isDrawerOpen = false; }

  handleIssueUpdated(issue: IssueModel) { this.store.applyIssue(issue); }

  priorityIcon(priority: string): string {
    const p = this.normalizePriority(priority);
    if (p === 'highest' || p === 'high') return 'arrow_upward';
    if (p === 'medium') return 'drag_handle';
    return 'arrow_downward';
  }

  shortIssueId(issue: IssueModel): string {
    return issue._id?.slice(-6)?.toUpperCase() || '------';
  }

  issueDisplayKey(issue: IssueModel): string {
    return issue.issueKey ? issue.issueKey : `#${this.shortIssueId(issue)}`;
  }

  normalizePriority(priority?: string): string {
    return (priority || 'MEDIUM').toLowerCase();
  }

  focusQuickAdd(status: IssueStatus): void {
    queueMicrotask(() => {
      (document.getElementById(`quick-add-${status}`) as HTMLInputElement | null)?.focus();
    });
  }

  statusLabel(status: IssueStatus): string {
    if (status === 'TODO') return 'To Do';
    if (status === 'IN_PROGRESS') return 'In Progress';
    if (status === 'IN_REVIEW') return 'In Review';
    if (status === 'DONE') return 'Done';
    return status;
  }

  issuesFor(status: string): IssueModel[] {
    return this.store.issues()[status] || [];
  }

  private statusTranslationKey(status: IssueStatus): string {
    if (status === 'TODO') return 'ISSUES.STATUS.TODO';
    if (status === 'IN_PROGRESS') return 'ISSUES.STATUS.IN_PROGRESS';
    if (status === 'IN_REVIEW') return 'ISSUES.STATUS.IN_REVIEW';
    if (status === 'DONE') return 'ISSUES.STATUS.DONE';
    return 'ISSUES.STATUS.TODO';
  }

  assigneeOptions(): OrgMember[] {
    const m = this.members();
    if (!this.projectMemberIds.size) return m;
    return m.filter((member) => this.projectMemberIds.has(member._id));
  }

  canEditBoard(): boolean { return this.userRole !== 'VIEWER'; }

  onSearchChanged(value: string): void {
    this.searchText.set(value || '');
    if (this.projectId) this.store.search(this.projectId, this.buildFilters());
  }

  onPriorityFilterChanged(value: string): void {
    this.selectedPriority.set(value || '');
    this.reloadBoard();
  }

  onStatusFilterChanged(value: string): void {
    this.selectedStatus.set(value || '');
    this.reloadBoard();
  }

  toggleAssigneeFilter(memberId: string): void {
    if (!memberId) {
      this.selectedAssigneeIds.set([]);
    } else {
      this.selectedAssigneeIds.update((ids) =>
        ids.includes(memberId) ? ids.filter((id) => id !== memberId) : [...ids, memberId]
      );
    }
    this.reloadBoard();
  }

  onGroupChanged(value: 'status' | 'assignee'): void { this.groupBy.set(value || 'status'); }

  onDragStarted(event: CdkDragStart<IssueModel>): void {
    const issue = event.source?.data;
    this.draggingIssueId.set(issue?._id || null);
  }

  onDragEnded(_: CdkDragEnd<IssueModel>): void {
    this.draggingIssueId.set(null);
  }

  quickAddIssue(status: IssueStatus, event: Event): void {
    event.preventDefault();
    const title = (this.quickAddDraft[status] || '').trim();
    if (!title || !this.projectId || this.creatingStatuses().has(status)) return;

    this.creatingStatuses.update((s) => { const n = new Set(s); n.add(status); return n; });
    this.api
      .post<IssueModel>(`/projects/${this.projectId}/issues`, { title, status, type: 'TASK', priority: 'MEDIUM' })
      .subscribe({
        next: (created) => {
          this.quickAddDraft[status] = '';
          this.store.applyIssue(created);
          this.socket.emit('issue_created', created);
          this.creatingStatuses.update((s) => { const n = new Set(s); n.delete(status); return n; });
        },
        error: () => {
          this.creatingStatuses.update((s) => { const n = new Set(s); n.delete(status); return n; });
        }
      });
  }

  private handleProjectIdChange(rawProjectId: string): void {
    const fallback = rawProjectId || this.projectContext.currentProjectId();
    if (!fallback || fallback === 'default') {
      this.api.get<ProjectModel[]>('/projects').subscribe((projects) => {
        const first = projects?.[0]?._id || '';
        if (!first) {
          this.store.reset();
          return;
        }
        this.startProjectSession(first);
      });
      return;
    }
    this.startProjectSession(fallback);
  }

  private startProjectSession(projectId: string): void {
    if (!projectId) return;
    const switched = projectId !== this.projectId;
    this.projectId = projectId;
    this.projectContext.setProject(projectId);

    if (switched) {
      this.socket.joinProject(projectId);
      this.resetFilters();
      this.loadProjectContext(projectId);
    }

    this.api.get<SprintBoardState>(`/projects/${projectId}/sprints`).subscribe({
      next: (state) => {
        const activeSprint = state?.active;
        this.activeSprintId = activeSprint?._id || '';
        this.activeSprintName.set(activeSprint?.name || '');
        const filters = this.buildFilters();
        if (this.activeSprintId) {
          filters['sprintId'] = this.activeSprintId;
        }
        this.store.load(projectId, filters);
      },
      error: () => {
        this.activeSprintId = '';
        this.activeSprintName.set('');
        this.store.load(projectId, this.buildFilters());
      }
    });
  }

  private resetFilters(): void {
    this.searchText.set('');
    this.selectedAssigneeIds.set([]);
    this.selectedPriority.set('');
    this.selectedStatus.set('');
    this.groupBy.set('status');
    this.selectedIssueId = null;
    this.isDrawerOpen = false;
  }

  private buildFilters(): Record<string, string> {
    const f: Record<string, string> = {};
    if (this.activeSprintId) f['sprintId'] = this.activeSprintId;
    if (this.searchText()) f['text'] = this.searchText();
    if (this.selectedStatus()) f['status'] = this.selectedStatus();
    if (this.selectedPriority()) f['priority'] = this.selectedPriority();
    if (this.selectedAssigneeIds().length) f['assigneeIds'] = this.selectedAssigneeIds().join(',');
    return f;
  }

  private loadProjectContext(projectId: string): void {
    this.api.get<ProjectModel>(`/projects/${projectId}`).subscribe((project) => {
      this.projectMemberIds = new Set(project.members || []);
      const states = project.workflow?.states?.length
        ? project.workflow.states
        : (['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'] as IssueStatus[]);
      this.columns.set(states.map((st) => ({ status: st, label: this.statusTranslationKey(st) })));
      const currentStatus = this.selectedStatus();
      if (currentStatus && !states.includes(currentStatus as IssueStatus)) this.selectedStatus.set('');
      const orgId = project.organizationId || this.readOrganizationId();
      if (!orgId) return;
      this.api.get<OrgMember[]>(`/organizations/${orgId}/members`)
        .subscribe((m) => this.members.set([...(m || [])]));
    });
  }

  private readOrganizationId(): string {
    try {
      return (JSON.parse(localStorage.getItem('user') || '{}') as { organizationId?: string }).organizationId || '';
    } catch {
      return '';
    }
  }
}
