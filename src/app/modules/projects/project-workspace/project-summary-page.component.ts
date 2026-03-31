import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { distinctUntilChanged, map } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { ProjectContextService } from '../../../core/services/project-context.service';
import { IssueModel } from '../../../shared/models/issue.model';
import { ProjectModel } from '../../../shared/models/project.model';
import { SprintModel } from '../../../shared/models/sprint.model';
import { UserDisplayPipe } from '../../../shared/pipes/user-display.pipe';
import { AppAvatarComponent } from '../../../shared/ui/components/app-avatar.component';
import { AppBadgeComponent } from '../../../shared/ui/components/app-badge.component';
import { AppCardComponent } from '../../../shared/ui/components/app-card.component';

@Component({
  selector: 'app-project-summary-page',
  standalone: true,
  imports: [CommonModule, RouterLink, AppCardComponent, AppBadgeComponent, AppAvatarComponent, UserDisplayPipe],
  template: `
    <div class="summary-grid" *ngIf="project() as current">
      <app-card title="Project overview">
        <p class="muted">{{ current.description || 'No description provided yet.' }}</p>
        <div class="row"><strong>Owner:</strong> <span>{{ current.owner | userDisplay }}</span></div>
        <div class="row"><strong>Members:</strong> <span>{{ current.members.length }}</span></div>
      </app-card>

      <app-card title="Recent issues">
        <a class="issue-row" *ngFor="let issue of recentIssues(); trackBy: trackIssue" [routerLink]="['/issues', issue._id]">
          <span>{{ issue.title }}</span>
          <app-badge [label]="issue.status" [color]="statusColor(issue.status)" />
        </a>
        <p *ngIf="!recentIssues().length" class="muted">No recent issues.</p>
      </app-card>

      <app-card title="Sprint status">
        <div class="row" *ngFor="let sprint of sprints(); trackBy: trackSprint">
          <span>{{ sprint.name }}</span>
          <strong>{{ sprint.status }}</strong>
        </div>
        <p *ngIf="!sprints().length" class="muted">No sprints yet.</p>
      </app-card>

      <app-card title="Team members">
        <div class="member" *ngFor="let member of current.members; trackBy: trackMember">
          <app-avatar [name]="member | userDisplay" [size]="22" />
          <span>{{ member | userDisplay }}</span>
        </div>
      </app-card>
    </div>
  `,
  styles: [`
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(280px, 1fr));
      gap: var(--space-3);
    }

    .row {
      display: flex;
      justify-content: space-between;
      padding: var(--space-1) 0;
      font-size: var(--font-sm);
      border-bottom: 1px solid var(--border-color);
    }

    .row:last-child {
      border-bottom: none;
    }

    .issue-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-1) 0;
      border-bottom: 1px solid var(--border-color);
      font-size: var(--font-sm);
    }

    .issue-row:last-child {
      border-bottom: none;
    }

    .member {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      font-size: var(--font-sm);
      padding: var(--space-1) 0;
    }

    .muted {
      color: var(--muted-color);
      font-size: var(--font-sm);
    }

    @media (max-width: 900px) {
      .summary-grid {
        grid-template-columns: 1fr;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProjectSummaryPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);
  private readonly projectContext = inject(ProjectContextService);
  private readonly destroyRef = inject(DestroyRef);

  readonly project = signal<ProjectModel | null>(null);
  readonly recentIssues = signal<IssueModel[]>([]);
  readonly sprints = signal<SprintModel[]>([]);
  private loadSeq = 0;

  ngOnInit(): void {
    this.route.parent?.paramMap
      .pipe(
        map((params) => params.get('projectId') || ''),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((projectId) => {
        if (!projectId) return;
        this.projectContext.setProject(projectId);
        this.loadSummary(projectId);
      });
  }

  statusColor(status: string): 'blue' | 'green' | 'amber' | 'neutral' {
    if (status === 'DONE') return 'green';
    if (status === 'IN_PROGRESS' || status === 'IN_REVIEW') return 'blue';
    return 'neutral';
  }

  trackIssue(_: number, issue: IssueModel): string {
    return issue._id;
  }

  trackSprint(_: number, sprint: SprintModel): string {
    return sprint._id;
  }

  trackMember(_: number, member: string): string {
    return member;
  }

  private loadSummary(projectId: string): void {
    const requestSeq = ++this.loadSeq;
    this.api.get<ProjectModel>(`/projects/${projectId}`).subscribe((project) => {
      if (requestSeq !== this.loadSeq) return;
      this.project.set(project);
    });
    this.api
      .get<IssueModel[]>('/issues', { projectId })
      .subscribe((rows) => {
        if (requestSeq !== this.loadSeq) return;
        this.recentIssues.set([...(rows || []).slice(0, 8)]);
      });
    this.api.get<SprintModel[]>(`/sprints/project/${projectId}`).subscribe((rows) => {
      if (requestSeq !== this.loadSeq) return;
      this.sprints.set([...(rows || [])]);
    });
  }
}
