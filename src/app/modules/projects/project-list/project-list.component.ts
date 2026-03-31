import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { filter } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../../shared/dialogs/confirm-dialog.component';
import {
  ProjectFormDialogComponent,
  ProjectFormDialogData,
  ProjectFormResult
} from '../../../shared/dialogs/project-form-dialog.component';
import { IssueModel } from '../../../shared/models/issue.model';
import { ProjectModel } from '../../../shared/models/project.model';
import { AppEmptyStateComponent } from '../../../shared/ui/components/app-empty-state.component';
import { AppPageHeaderComponent } from '../../../shared/ui/components/app-page-header.component';

interface ProjectCardView extends ProjectModel {
  issueCount: number;
  lastUpdated: string;
}

@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatDialogModule,
    AppPageHeaderComponent,
    AppEmptyStateComponent
  ],
  template: `
    <app-page-header [title]="'PROJECTS.LIST.TITLE' | translate" [subtitle]="'PROJECTS.LIST.SUBTITLE' | translate">
      <button mat-flat-button color="primary" (click)="openCreate()">
        <mat-icon>add</mat-icon> {{ 'PROJECTS.LIST.CREATE' | translate }}
      </button>
    </app-page-header>

    <section class="grid" *ngIf="projectCards().length; else noProjects">
      <div *ngFor="let p of projectCards(); trackBy: trackById" class="project-card">
        <a class="card-link" [routerLink]="['/projects', p._id]">
          <div class="pc-icon"><mat-icon>folder</mat-icon></div>
          <div class="pc-body">
            <h3>{{ p.name }}</h3>
            <p class="pc-desc">{{ p.description || ('PROJECTS.LIST.NO_DESCRIPTION' | translate) }}</p>
            <div class="pc-meta">
              <span>{{ p.issueCount }} {{ 'PROJECTS.LIST.ISSUE_COUNT' | translate }}</span>
              <span>{{ 'PROJECTS.LIST.LAST_UPDATED' | translate }}: {{ p.lastUpdated }}</span>
            </div>
          </div>
        </a>
        <button mat-icon-button [matMenuTriggerFor]="menu" class="card-menu" (click)="$event.stopPropagation()">
          <mat-icon>more_vert</mat-icon>
        </button>
        <mat-menu #menu="matMenu">
          <button mat-menu-item (click)="openEdit(p)"><mat-icon>edit</mat-icon> Edit</button>
          <button mat-menu-item (click)="confirmDelete(p)"><mat-icon>delete</mat-icon> Delete</button>
        </mat-menu>
      </div>
    </section>

    <ng-template #noProjects>
      <app-empty-state icon="folder_off" [message]="'DASHBOARD.NO_PROJECTS' | translate" />
    </ng-template>
  `,
  styles: [
    `
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
        gap: var(--space-3);
      }

      .project-card {
        position: relative;
        background: var(--surface-color);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md);
        transition: box-shadow 100ms ease;
      }

      .project-card:hover {
        box-shadow: var(--shadow-sm);
      }

      .card-link {
        display: flex;
        gap: var(--space-3);
        padding: var(--space-4);
        padding-right: 48px;
        text-decoration: none;
        color: inherit;
      }

      .card-menu {
        position: absolute;
        top: var(--space-2);
        right: var(--space-1);
      }

      .pc-icon {
        width: 36px;
        height: 36px;
        border-radius: var(--radius-sm);
        background: var(--brand-color-soft);
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--brand-color);
        flex-shrink: 0;
      }

      .pc-icon mat-icon {
        font-size: 20px;
        width: 20px;
        height: 20px;
      }

      .pc-body h3 {
        font-size: var(--font-md);
        font-weight: 600;
        margin-bottom: 2px;
      }

      .pc-desc {
        font-size: var(--font-sm);
        color: var(--muted-color);
        margin: 0 0 var(--space-2);
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .pc-meta {
        display: flex;
        gap: var(--space-4);
        font-size: var(--font-xs);
        color: var(--muted-color);
      }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProjectListComponent implements OnInit {
  readonly projectCards = signal<ProjectCardView[]>([]);

  constructor(private readonly api: ApiService, private readonly dialog: MatDialog) {}

  ngOnInit(): void {
    this.loadProjects();
  }

  openCreate() {
    const ref = this.dialog.open(ProjectFormDialogComponent, {
      data: {} as ProjectFormDialogData
    });
    ref.afterClosed().pipe(filter(Boolean)).subscribe((result: ProjectFormResult) => {
      this.api.post('/projects', result).subscribe(() => this.loadProjects());
    });
  }

  openEdit(project: ProjectCardView) {
    const ref = this.dialog.open(ProjectFormDialogComponent, {
      data: { project } as ProjectFormDialogData
    });
    ref.afterClosed().pipe(filter(Boolean)).subscribe((result: ProjectFormResult) => {
      this.api.patch(`/projects/${project._id}`, result).subscribe(() => this.loadProjects());
    });
  }

  confirmDelete(project: ProjectCardView) {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Delete Project',
        message: `Are you sure you want to delete "${project.name}"? This cannot be undone.`
      } as ConfirmDialogData
    });
    ref.afterClosed().pipe(filter(Boolean)).subscribe(() => {
      this.api.delete(`/projects/${project._id}`).subscribe(() => this.loadProjects());
    });
  }

  trackById(_: number, p: ProjectCardView) { return p._id; }

  private loadProjects() {
    this.api.get<ProjectModel[]>('/projects').subscribe((projects) => {
      const list = projects || [];
      this.api.get<IssueModel[]>('/issues').subscribe((issues) => {
        const issueList = issues || [];
        const counts = new Map<string, number>();
        const updated = new Map<string, string>();
        for (const issue of issueList) {
          counts.set(issue.projectId, (counts.get(issue.projectId) || 0) + 1);
          if (issue.updatedAt) {
            const cur = updated.get(issue.projectId);
            if (!cur || new Date(issue.updatedAt).getTime() > new Date(cur).getTime()) {
              updated.set(issue.projectId, issue.updatedAt);
            }
          }
        }
        this.projectCards.set(list.map((p) => ({
          ...p,
          issueCount: counts.get(p._id) || 0,
          lastUpdated: this.fmt(updated.get(p._id))
        })));
      });
    });
  }

  private fmt(v?: string): string {
    if (!v) return '—';
    return new Date(v).toLocaleDateString();
  }
}
