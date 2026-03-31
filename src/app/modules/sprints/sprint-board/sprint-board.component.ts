import { CdkDragDrop, DragDropModule, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router } from '@angular/router';
import { distinctUntilChanged, map } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { ProjectContextService } from '../../../core/services/project-context.service';
import { IssueModel } from '../../../shared/models/issue.model';
import { SprintBoardState, SprintModel } from '../../../shared/models/sprint.model';
import { AppEmptyStateComponent } from '../../../shared/ui/components/app-empty-state.component';
import { AppPageHeaderComponent } from '../../../shared/ui/components/app-page-header.component';
import { IssueService } from '../../issues/issue.service';
import { SprintService } from '../sprint.service';

@Component({
  selector: 'app-sprint-board',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    DragDropModule,
    AppPageHeaderComponent,
    AppEmptyStateComponent
  ],
  template: `
    <app-page-header title="Sprint Board" subtitle="Active sprint and backlog only">
      <button mat-flat-button color="primary" (click)="reload()">
        <mat-icon>refresh</mat-icon> Refresh
      </button>
    </app-page-header>

    <mat-button-toggle-group [value]="viewMode()" (change)="setViewMode($event.value)" class="view-toggle">
      <mat-button-toggle value="active">Active Sprint</mat-button-toggle>
      <mat-button-toggle value="backlog">Backlog</mat-button-toggle>
    </mat-button-toggle-group>

    <div class="error" *ngIf="error()">{{ error() }}</div>

    <section *ngIf="loading()" class="skeleton-wrap">
      <div class="skeleton active"></div>
      <div class="skeleton-row">
        <div class="skeleton card" *ngFor="let _ of [1,2,3,4]"></div>
      </div>
    </section>

    <section *ngIf="!loading() && viewMode() === 'active' && state().active; else noSprints" class="active-zone">
      <header class="zone-header">
        <h3>ACTIVE SPRINT: {{ state().active!.name }}</h3>
        <button mat-stroked-button color="primary" (click)="complete(state().active!)">Complete Sprint</button>
      </header>
      <div
        class="drop-zone"
        cdkDropList
        [id]="dropId(state().active!._id)"
        [cdkDropListData]="issuesBySprint()[state().active!._id] || []"
        [cdkDropListConnectedTo]="connectedDropIds()"
        (cdkDropListDropped)="onDropToSprint($event, state().active!._id)"
      >
        <div class="issue" *ngFor="let issue of issuesBySprint()[state().active!._id] || []; trackBy: trackIssue" cdkDrag [cdkDragPreviewContainer]="'global'" [cdkDragStartDelay]="{touch:120, mouse:0}">
          <span class="issue-key">[{{ issue.issueKey || issue._id.slice(-6).toUpperCase() }}]</span>
          <span class="issue-title">{{ issue.title }}</span>
          <span class="carry-forward-pill" *ngIf="(issue.carryForwardCount || 0) > 0">
            CF {{ issue.carryForwardCount }}
          </span>
          <ng-template cdkDragPreview [matchSize]="true">
            <div class="issue issue--preview">
              <span class="issue-key">[{{ issue.issueKey || issue._id.slice(-6).toUpperCase() }}]</span>
              <span class="issue-title">{{ issue.title }}</span>
              <span class="carry-forward-pill" *ngIf="(issue.carryForwardCount || 0) > 0">
                CF {{ issue.carryForwardCount }}
              </span>
            </div>
          </ng-template>
        </div>
      </div>
    </section>

    <section *ngIf="!loading() && viewMode() === 'backlog'" class="active-zone">
      <header class="zone-header">
        <h3>BACKLOG</h3>
        <button mat-stroked-button color="primary" *ngIf="state().active" (click)="setViewMode('active')">
          Go to Active Sprint
        </button>
      </header>
      <div
        class="drop-zone"
        cdkDropList
        [id]="dropId('backlog')"
        [cdkDropListData]="backlogIssues()"
        [cdkDropListConnectedTo]="connectedDropIds()"
        (cdkDropListDropped)="onDropToBacklog($event)"
      >
        <div class="issue" *ngFor="let issue of backlogIssues(); trackBy: trackIssue" cdkDrag [cdkDragPreviewContainer]="'global'" [cdkDragStartDelay]="{touch:120, mouse:0}">
          <span class="issue-key">[{{ issue.issueKey || issue._id.slice(-6).toUpperCase() }}]</span>
          <span class="issue-title">{{ issue.title }}</span>
          <span class="carry-forward-pill" *ngIf="(issue.carryForwardCount || 0) > 0">
            CF {{ issue.carryForwardCount }}
          </span>
          <ng-template cdkDragPreview [matchSize]="true">
            <div class="issue issue--preview">
              <span class="issue-key">[{{ issue.issueKey || issue._id.slice(-6).toUpperCase() }}]</span>
              <span class="issue-title">{{ issue.title }}</span>
              <span class="carry-forward-pill" *ngIf="(issue.carryForwardCount || 0) > 0">
                CF {{ issue.carryForwardCount }}
              </span>
            </div>
          </ng-template>
        </div>
      </div>
    </section>

    <ng-template #noSprints>
      <app-empty-state icon="event_repeat" message="No active sprint found" />
    </ng-template>
  `,
  styles: [
    `
      .error { color: #c62828; margin-bottom: 8px; }
      .zone-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; }
      .active-zone { border:1px solid var(--border-color); padding:12px; border-radius:8px; margin-bottom:16px; background:#fff; }
      .drop-zone { min-height:84px; background:#fafbfc; border:1px dashed var(--border-color); border-radius:8px; padding:8px; display:flex; flex-direction:column; gap:6px; }
      .issue { background:#fff; border:1px solid var(--border-color); border-radius:6px; padding:8px; text-decoration:none; color:inherit; display:flex; align-items:center; gap:8px; cursor:grab; transition: box-shadow 120ms ease, border-color 120ms ease; }
      .issue:hover { border-color: var(--brand-color); }
      .issue:active { cursor:grabbing; }
      .issue-key { color: var(--muted-color); font-size: 12px; white-space: nowrap; }
      .issue-title { min-width: 0; text-overflow: ellipsis; overflow: hidden; white-space: nowrap; }
      .issue--preview { box-shadow: 0 8px 18px rgba(9,30,66,0.22); border-color: color-mix(in srgb, var(--brand-color) 30%, var(--border-color)); }
      .carry-forward-pill {
        margin-left: auto;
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
      }
      .view-toggle { margin-bottom: 10px; }
      .skeleton-wrap { display:flex; flex-direction:column; gap:12px; }
      .skeleton { background: linear-gradient(90deg,#eee,#f8f8f8,#eee); background-size: 200% 100%; animation: pulse 1.2s infinite; border-radius:8px; }
      .skeleton.active { height:140px; }
      .skeleton-row { display:flex; gap:12px; overflow:hidden; }
      .skeleton.card { width:280px; height:180px; }
      @keyframes pulse { 0% { background-position: 0 0; } 100% { background-position: -200% 0; } }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SprintBoardComponent implements OnInit {
  readonly state = signal<SprintBoardState>({ active: null, upcoming: [], completed: [] });
  readonly loading = signal(false);
  readonly error = signal('');
  readonly issuesBySprint = signal<Record<string, IssueModel[]>>({});
  readonly backlogIssues = signal<IssueModel[]>([]);
  readonly viewMode = signal<'active' | 'backlog'>('active');
  private projectId = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly api: ApiService,
    private readonly projectContext: ProjectContextService,
    private readonly destroyRef: DestroyRef,
    private readonly sprintService: SprintService,
    private readonly issueService: IssueService
  ) {}

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        map((params) => params.get('projectId') || ''),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((projectId) => {
        if (!projectId || projectId === 'default') {
          this.resolveDefaultProjectAndLoad();
          return;
        }
        this.activateProject(projectId);
      });

    this.sprintService.state$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((s) => this.state.set(s));
    this.sprintService.loading$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((v) => this.loading.set(v));
    this.sprintService.error$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((v) => this.error.set(v));
  }

  reload() {
    if (!this.projectId) return;
    this.sprintService.load(this.projectId).subscribe({
      next: () => this.loadIssues(),
      error: () => this.sprintService.setError('Unable to load sprint board')
    });
  }

  start(sprint: SprintModel) {
    this.sprintService.startSprint(sprint._id).subscribe({
      next: () => this.loadIssues(),
      error: () => this.sprintService.setError('Failed to start sprint')
    });
  }

  complete(sprint: SprintModel) {
    this.sprintService.completeSprint(sprint._id).subscribe({
      next: () => this.loadIssues(),
      error: () => this.sprintService.setError('Failed to complete sprint')
    });
  }

  setViewMode(mode: 'active' | 'backlog'): void {
    this.viewMode.set(mode);
  }

  onDropToSprint(event: CdkDragDrop<IssueModel[]>, targetSprintId: string) {
    if (event.previousContainer === event.container) {
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
      this.issuesBySprint.set({ ...this.issuesBySprint() });
      return;
    }
    const issue = event.previousContainer.data[event.previousIndex];
    const previousSnapshot = JSON.parse(JSON.stringify(this.issuesBySprint())) as Record<string, IssueModel[]>;
    transferArrayItem(event.previousContainer.data, event.container.data, event.previousIndex, event.currentIndex);
    this.issuesBySprint.set({ ...this.issuesBySprint() });
    this.issueService.moveIssue(issue._id, targetSprintId, event.currentIndex).subscribe({
      error: (err: HttpErrorResponse) => {
        this.issuesBySprint.set(previousSnapshot);
        if (err.status === 403) {
          this.router.navigate(['/access-denied']);
          return;
        }
        this.sprintService.setError('Move failed, reverted');
      }
    });
  }

  onDropToBacklog(event: CdkDragDrop<IssueModel[]>) {
    if (event.previousContainer === event.container) {
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
      this.backlogIssues.set([...this.backlogIssues()]);
      return;
    }
    const issue = event.previousContainer.data[event.previousIndex];
    const previousSprintSnapshot = JSON.parse(JSON.stringify(this.issuesBySprint())) as Record<string, IssueModel[]>;
    const previousBacklogSnapshot = [...this.backlogIssues()];
    transferArrayItem(event.previousContainer.data, event.container.data, event.previousIndex, event.currentIndex);
    this.issuesBySprint.set({ ...this.issuesBySprint() });
    this.backlogIssues.set([...this.backlogIssues()]);
    this.issueService.moveToBacklog(issue._id, event.currentIndex).subscribe({
      error: () => {
        this.issuesBySprint.set(previousSprintSnapshot);
        this.backlogIssues.set(previousBacklogSnapshot);
      }
    });
  }

  connectedDropIds(): string[] {
    const ids: string[] = [this.dropId('backlog')];
    if (this.state().active) ids.push(this.dropId(this.state().active!._id));
    return ids;
  }

  dropId(sprintId: string) { return `sprint-${sprintId}`; }
  trackSprint(_: number, s: SprintModel) { return s._id; }
  trackIssue(_: number, issue: IssueModel) { return issue._id; }

  private activateProject(projectId: string) {
    this.projectId = projectId;
    this.projectContext.setProject(projectId);
    this.reload();
  }

  private loadIssues() {
    if (!this.projectId) return;
    this.issueService.getIssues(this.projectId).subscribe({
      next: (issues) => {
        const map: Record<string, IssueModel[]> = {};
        const valid = new Set<string>();
        if (this.state().active) valid.add(this.state().active!._id);
        for (const sprintId of valid) map[sprintId] = [];
        const backlog: IssueModel[] = [];
        (issues || []).forEach((i) => {
          if (i.sprintId && valid.has(i.sprintId)) {
            map[i.sprintId].push(i);
          } else if (!i.sprintId) {
            backlog.push(i);
          }
        });
        this.issuesBySprint.set(map);
        this.backlogIssues.set(backlog);
      },
      error: (err: HttpErrorResponse) => {
        if (err.status === 403) {
          this.router.navigate(['/access-denied']);
          return;
        }
        this.sprintService.setError('Unable to load sprint items');
      }
    });
  }

  private resolveDefaultProjectAndLoad(): void {
    this.api.get<Array<{ _id: string }>>('/projects').subscribe((projects: Array<{ _id: string }>) => {
      this.projectId = projects?.[0]?._id || '';
      if (!this.projectId) {
        this.state.set({ active: null, upcoming: [], completed: [] });
        return;
      }
      this.activateProject(this.projectId);
    });
  }
}
