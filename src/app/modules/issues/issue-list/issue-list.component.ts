import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, Input, OnInit, ViewChild, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatSelectModule } from '@angular/material/select';
import { MatChipsModule } from '@angular/material/chips';
import { MatSidenavModule } from '@angular/material/sidenav';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { combineLatest, distinctUntilChanged, filter, map, of } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { ProjectContextService } from '../../../core/services/project-context.service';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../../shared/dialogs/confirm-dialog.component';
import { IssueDetailDrawerComponent } from '../../../shared/components/issue-detail-drawer.component';
import {
  IssueFormDialogComponent,
  IssueFormDialogData,
  IssueFormResult
} from '../../../shared/dialogs/issue-form-dialog.component';
import { AppAvatarComponent } from '../../../shared/ui/components/app-avatar.component';
import { AppBadgeComponent } from '../../../shared/ui/components/app-badge.component';
import { AppEmptyStateComponent } from '../../../shared/ui/components/app-empty-state.component';
import { AppPageHeaderComponent } from '../../../shared/ui/components/app-page-header.component';
import { IssueModel, IssueStatus } from '../../../shared/models/issue.model';
import { UserDisplayPipe } from '../../../shared/pipes/user-display.pipe';
import { IssueService } from '../issue.service';

@Component({
  selector: 'app-issue-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TranslateModule,
    MatTableModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatChipsModule,
    MatSidenavModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatDialogModule,
    AppPageHeaderComponent,
    AppEmptyStateComponent,
    AppBadgeComponent,
    AppAvatarComponent,
    UserDisplayPipe,
    IssueDetailDrawerComponent
  ],
  template: `
    <mat-drawer-container class="drawer-container" autosize>
      <mat-drawer-content>
        <app-page-header [title]="'ISSUES.LIST.TITLE' | translate" [subtitle]="'ISSUES.LIST.SUBTITLE' | translate">
          <button mat-flat-button color="primary" (click)="openCreate()">
            <mat-icon>add</mat-icon> Create Issue
          </button>
        </app-page-header>

        <section class="filter-bar">
          <mat-form-field appearance="outline" class="filter">
            <mat-label>{{ 'ISSUES.FILTER.STATUS' | translate }}</mat-label>
            <mat-select [(ngModel)]="statusFilter" (ngModelChange)="onFiltersChanged()">
              <mat-option value="">{{ 'ISSUES.FILTER.ALL' | translate }}</mat-option>
              <mat-option *ngFor="let s of statuses" [value]="s">{{ ('ISSUES.STATUS.' + s) | translate }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" class="filter">
            <mat-label>{{ 'ISSUES.FILTER.PRIORITY' | translate }}</mat-label>
            <mat-select [(ngModel)]="priorityFilter" (ngModelChange)="onFiltersChanged()">
              <mat-option value="">{{ 'ISSUES.FILTER.ALL' | translate }}</mat-option>
              <mat-option *ngFor="let p of priorities" [value]="p">{{ p }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" class="filter">
            <mat-label>{{ 'ISSUES.FILTER.ASSIGNEE' | translate }}</mat-label>
            <mat-select [(ngModel)]="assigneeFilter" (ngModelChange)="onFiltersChanged()">
              <mat-option value="">{{ 'ISSUES.FILTER.ALL' | translate }}</mat-option>
              <mat-option *ngFor="let a of assignees" [value]="a">{{ a | userDisplay }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" class="filter">
            <mat-label>{{ 'ISSUES.FILTER.LABELS' | translate }}</mat-label>
            <mat-select [(ngModel)]="labelFilter" (ngModelChange)="onFiltersChanged()" multiple>
              <mat-option *ngFor="let l of labels" [value]="l">{{ l }}</mat-option>
            </mat-select>
          </mat-form-field>
          <button mat-stroked-button type="button" (click)="resetFilters()">
            {{ 'ISSUES.FILTER.RESET' | translate }}
          </button>
        </section>

        <section class="active-filters" *ngIf="activeFilters.length">
          <span class="active-filters__label">{{ 'ISSUES.FILTER.ACTIVE' | translate }}:</span>
          <mat-chip-set>
            <mat-chip *ngFor="let f of activeFilters" [removable]="true" (removed)="removeFilter(f.key)">
              {{ f.label }}: {{ f.key === 'assignee' ? (f.value | userDisplay) : f.value }}
              <button matChipRemove aria-label="Remove filter">
                <mat-icon>cancel</mat-icon>
              </button>
            </mat-chip>
          </mat-chip-set>
        </section>

        <section class="table-loading" *ngIf="isLoading()">Loading issues...</section>

        <section class="table-container" *ngIf="!isLoading() && dataSource.data.length; else empty">
          <table mat-table [dataSource]="dataSource" matSort class="issue-table">
            <ng-container matColumnDef="title">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>{{ 'ISSUES.TABLE.TITLE' | translate }}</th>
              <td mat-cell *matCellDef="let row">
                <span class="issue-link">{{ row.title }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>{{ 'ISSUES.TABLE.STATUS' | translate }}</th>
              <td mat-cell *matCellDef="let row">
                <app-badge [label]="('ISSUES.STATUS.' + row.status) | translate" [color]="statusColor(row.status)" />
              </td>
            </ng-container>

            <ng-container matColumnDef="priority">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>{{ 'ISSUES.TABLE.PRIORITY' | translate }}</th>
              <td mat-cell *matCellDef="let row">
                <span class="priority-cell" [class]="'priority-cell--' + row.priority?.toLowerCase()">
                  <mat-icon class="priority-icon">{{ priorityIcon(row.priority) }}</mat-icon>
                  {{ row.priority }}
                </span>
              </td>
            </ng-container>

            <ng-container matColumnDef="assignee">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>{{ 'ISSUES.TABLE.ASSIGNEE' | translate }}</th>
              <td mat-cell *matCellDef="let row">
                <div class="assignee-cell" *ngIf="row.assignee">
                  <app-avatar [name]="row.assignee | userDisplay" [size]="22" />
                  <span>{{ row.assignee | userDisplay }}</span>
                </div>
                <span *ngIf="!row.assignee" class="unassigned">Unassigned</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="updatedAt">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>{{ 'ISSUES.TABLE.UPDATED_AT' | translate }}</th>
              <td mat-cell *matCellDef="let row">{{ formatDate(row.updatedAt) }}</td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let row">
                <button mat-icon-button [matMenuTriggerFor]="rowMenu" (click)="$event.stopPropagation()">
                  <mat-icon>more_vert</mat-icon>
                </button>
                <mat-menu #rowMenu="matMenu">
                  <button mat-menu-item (click)="openEdit(row); $event.stopPropagation()"><mat-icon>edit</mat-icon> Edit</button>
                  <button mat-menu-item (click)="confirmDelete(row); $event.stopPropagation()"><mat-icon>delete</mat-icon> Delete</button>
                </mat-menu>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns" class="issue-row" (click)="openIssue(row)"></tr>
          </table>
        </section>

        <ng-template #empty>
          <app-empty-state *ngIf="!isLoading()" icon="task" [message]="'DASHBOARD.NO_ISSUES' | translate" />
        </ng-template>
      </mat-drawer-content>

      <mat-drawer class="issue-drawer" position="end" mode="over" [opened]="isDrawerOpen" (closedStart)="closeIssueDrawer()">
        <app-issue-detail-drawer
          [issueId]="selectedIssueId"
          (close)="closeIssueDrawer()"
          (issueUpdated)="applyIssueUpdate($event)"
        />
      </mat-drawer>
    </mat-drawer-container>
  `,
  styles: [
    `
      .filter-bar {
        display: flex;
        gap: var(--space-2);
        flex-wrap: wrap;
        margin-bottom: var(--space-3);
      }

      .active-filters {
        display: flex;
        align-items: center;
        gap: var(--space-2);
        margin-bottom: var(--space-3);
        flex-wrap: wrap;
      }

      .active-filters__label {
        color: var(--muted-color);
        font-size: var(--font-xs);
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      .drawer-container {
        background: transparent;
      }

      .issue-drawer {
        border-left: 1px solid var(--border-color);
      }

      .filter {
        flex: 1;
        min-width: 140px;
        max-width: 220px;
      }

      .table-container {
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md);
        overflow: auto;
        background: var(--surface-color);
      }

      .table-loading {
        border: 1px dashed var(--border-color);
        border-radius: var(--radius-md);
        padding: var(--space-4);
        color: var(--muted-color);
        font-size: var(--font-sm);
      }

      .issue-table {
        width: 100%;
        min-width: 780px;
      }

      .issue-row:hover {
        background: color-mix(in srgb, var(--brand-color) 4%, transparent);
      }

      .issue-link {
        color: var(--text-color);
        font-weight: 500;
      }

      .issue-link:hover {
        color: var(--brand-color);
      }

      .assignee-cell {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: var(--font-sm);
      }

      .unassigned {
        color: var(--muted-color);
        font-size: var(--font-sm);
      }

      .priority-cell {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: var(--font-sm);
        font-weight: 500;
      }

      .priority-icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
      }

      .priority-cell--high { color: #de350b; }
      .priority-cell--medium { color: #ff991f; }
      .priority-cell--low { color: #36b37e; }

      @media (max-width: 768px) {
        .filter-bar { flex-direction: column; }
        .filter { max-width: none; }
      }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class IssueListComponent implements OnInit {
  @Input() projectId = '';
  @ViewChild(MatSort) sort?: MatSort;
  readonly displayedColumns = ['title', 'status', 'priority', 'assignee', 'updatedAt', 'actions'];
  readonly statuses: IssueStatus[] = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];
  readonly dataSource = new MatTableDataSource<IssueModel>([]);
  private sourceIssues: IssueModel[] = [];
  assignees: string[] = [];
  labels: string[] = [];
  priorities: string[] = [];
  statusFilter = '';
  assigneeFilter = '';
  labelFilter: string[] = [];
  priorityFilter = '';
  selectedIssueId: string | null = null;
  isDrawerOpen = false;
  readonly isLoading = signal(false);
  private currentProjectId = '';

  constructor(
    private readonly api: ApiService,
    private readonly issueService: IssueService,
    private readonly route: ActivatedRoute,
    private readonly dialog: MatDialog,
    private readonly projectContext: ProjectContextService,
    private readonly destroyRef: DestroyRef
  ) {}

  ngOnInit(): void {
    combineLatest([
      this.route.queryParamMap,
      this.route.paramMap,
      this.route.parent?.paramMap ?? of(convertToParamMap({}))
    ])
      .pipe(
        map(([queryParams, routeParams, parentParams]) =>
          this.projectId ||
          queryParams.get('projectId') ||
          routeParams.get('projectId') ||
          parentParams.get('projectId') ||
          ''
        ),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((projectId) => {
        this.currentProjectId = projectId;
        if (projectId) this.projectContext.setProject(projectId);
        this.loadFilterOptions(projectId);
        this.loadIssues();
      });
  }

  ngAfterViewInit(): void {
    if (this.sort) this.dataSource.sort = this.sort;
  }

  onFiltersChanged() {
    this.loadIssues();
  }

  openCreate() {
    const ref = this.dialog.open(IssueFormDialogComponent, {
      data: { projectId: this.resolvedProjectId() } as IssueFormDialogData
    });
    ref.afterClosed().pipe(filter(Boolean)).subscribe((result: IssueFormResult) => {
      this.issueService.createIssue(this.resolvedProjectId(), result).subscribe(() => this.loadIssues());
    });
  }

  openEdit(issue: IssueModel) {
    const ref = this.dialog.open(IssueFormDialogComponent, {
      data: { issue } as IssueFormDialogData
    });
    ref.afterClosed().pipe(filter(Boolean)).subscribe((result: IssueFormResult) => {
      const { projectId, ...payload } = result;
      this.api.patch(`/issues/${issue._id}`, payload).subscribe(() => this.loadIssues());
    });
  }

  confirmDelete(issue: IssueModel) {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Delete Issue',
        message: `Are you sure you want to delete "${issue.title}"?`
      } as ConfirmDialogData
    });
    ref.afterClosed().pipe(filter(Boolean)).subscribe(() => {
      this.api.delete(`/issues/${issue._id}`).subscribe(() => this.loadIssues());
    });
  }

  openIssue(issue: IssueModel) {
    this.selectedIssueId = issue._id;
    this.isDrawerOpen = true;
  }

  closeIssueDrawer() {
    this.isDrawerOpen = false;
  }

  applyIssueUpdate(updated: IssueModel) {
    this.sourceIssues = this.sourceIssues.map((issue) => (issue._id === updated._id ? updated : issue));
    this.dataSource.data = this.sourceIssues;
  }

  resetFilters() {
    this.statusFilter = '';
    this.assigneeFilter = '';
    this.priorityFilter = '';
    this.labelFilter = [];
    this.loadIssues();
  }

  removeFilter(key: 'status' | 'assignee' | 'priority' | 'labels') {
    if (key === 'status') this.statusFilter = '';
    if (key === 'assignee') this.assigneeFilter = '';
    if (key === 'priority') this.priorityFilter = '';
    if (key === 'labels') this.labelFilter = [];
    this.loadIssues();
  }

  formatDate(v?: string): string {
    if (!v) return '—';
    return new Date(v).toLocaleDateString();
  }

  statusColor(status: string): 'blue' | 'amber' | 'green' | 'neutral' {
    if (status === 'TODO') return 'blue';
    if (status === 'IN_PROGRESS') return 'amber';
    if (status === 'IN_REVIEW') return 'amber';
    if (status === 'DONE') return 'green';
    return 'neutral';
  }

  priorityIcon(priority: string): string {
    const p = priority?.toLowerCase();
    if (p === 'high') return 'arrow_upward';
    if (p === 'medium') return 'drag_handle';
    if (p === 'low') return 'arrow_downward';
    return 'remove';
  }

  private resolvedProjectId(): string {
    return this.projectId || this.currentProjectId || this.route.snapshot.queryParamMap.get('projectId') || '';
  }

  get activeFilters(): Array<{ key: 'status' | 'assignee' | 'priority' | 'labels'; label: string; value: string }> {
    const result: Array<{ key: 'status' | 'assignee' | 'priority' | 'labels'; label: string; value: string }> = [];
    if (this.statusFilter) result.push({ key: 'status', label: 'Status', value: this.statusFilter });
    if (this.assigneeFilter) result.push({ key: 'assignee', label: 'Assignee', value: this.assigneeFilter });
    if (this.priorityFilter) result.push({ key: 'priority', label: 'Priority', value: this.priorityFilter });
    if (this.labelFilter.length) result.push({ key: 'labels', label: 'Labels', value: this.labelFilter.join(', ') });
    return result;
  }

  private loadFilterOptions(projectId = this.resolvedProjectId()) {
    const pid = projectId;
    const params = pid ? { projectId: pid } : undefined;
    if (!pid) return;
    this.issueService.getIssues(pid, params).subscribe((data: IssueModel[]) => {
      const allIssues = data || [];
      this.assignees = [...new Set(allIssues.map((i: IssueModel) => i.assignee).filter(Boolean))] as string[];
      this.labels = [...new Set(allIssues.flatMap((i: IssueModel) => i.labels || []))] as string[];
      this.priorities = [...new Set(allIssues.map((i: IssueModel) => i.priority).filter(Boolean))] as string[];
    });
  }

  private loadIssues() {
    const pid = this.resolvedProjectId();
    const params: Record<string, string> = {};
    if (pid) params['projectId'] = pid;
    if (this.statusFilter) params['status'] = this.statusFilter;
    if (this.assigneeFilter) params['assignee'] = this.assigneeFilter;
    if (this.priorityFilter) params['priority'] = this.priorityFilter;
    if (this.labelFilter.length) params['labelsCsv'] = this.labelFilter.join(',');

    this.isLoading.set(true);
    if (!pid) {
      this.sourceIssues = [];
      this.dataSource.data = [];
      this.isLoading.set(false);
      return;
    }
    this.issueService.getIssues(pid, params).subscribe({
      next: (data: IssueModel[]) => {
        this.sourceIssues = [...(data || [])];
        this.dataSource.data = [...this.sourceIssues];
        if (this.sort) this.dataSource.sort = this.sort;
        this.isLoading.set(false);
      },
      error: () => {
        this.sourceIssues = [];
        this.dataSource.data = [];
        this.isLoading.set(false);
      }
    });
  }
}
