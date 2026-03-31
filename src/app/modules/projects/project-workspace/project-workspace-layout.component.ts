import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { catchError, distinctUntilChanged, map, of } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { ProjectContextService } from '../../../core/services/project-context.service';
import { ProjectModel } from '../../../shared/models/project.model';
import { AppAvatarComponent } from '../../../shared/ui/components/app-avatar.component';
import { AppPageHeaderComponent } from '../../../shared/ui/components/app-page-header.component';

interface ProjectConfigResponse {
  enabledModules: string[];
}

interface WorkspaceTab {
  key: string;
  label: string;
  icon: string;
  adminOnly?: boolean;
}

@Component({
  selector: 'app-project-workspace-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatButtonModule,
    MatIconModule,
    AppAvatarComponent,
    AppPageHeaderComponent
  ],
  template: `
    <ng-container *ngIf="project() as current">
      <app-page-header [title]="current.name" [subtitle]="current.description || ''">
        <app-avatar [name]="current.name" [size]="28" />
        <button mat-icon-button [attr.aria-label]="isStarred() ? 'Unstar project' : 'Star project'" (click)="toggleStar()">
          <mat-icon>{{ isStarred() ? 'star' : 'star_outline' }}</mat-icon>
        </button>
        <button mat-stroked-button [routerLink]="['/projects']">
          <mat-icon>arrow_back</mat-icon>
          Projects
        </button>
      </app-page-header>

      <nav class="workspace-tabs">
        <a
          *ngFor="let tab of visibleTabs(); trackBy: trackTab"
          class="workspace-tab"
          [routerLink]="['/projects', projectId(), tab.key]"
          routerLinkActive="workspace-tab--active"
        >
          <mat-icon>{{ tab.icon }}</mat-icon>
          <span>{{ tab.label }}</span>
        </a>
      </nav>

      <router-outlet></router-outlet>
    </ng-container>
  `,
  styles: [`
    .workspace-tabs {
      display: flex;
      gap: var(--space-1);
      overflow-x: auto;
      border-bottom: 1px solid var(--border-color);
      margin-bottom: var(--space-3);
      padding-bottom: var(--space-1);
    }

    .workspace-tab {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 10px;
      border-radius: var(--radius-sm);
      color: var(--muted-color);
      font-size: var(--font-sm);
      white-space: nowrap;
      border: 1px solid transparent;
    }

    .workspace-tab:hover {
      background: color-mix(in srgb, var(--brand-color) 8%, transparent);
      color: var(--text-color);
    }

    .workspace-tab--active {
      color: var(--brand-color);
      border-color: color-mix(in srgb, var(--brand-color) 34%, var(--border-color));
      background: color-mix(in srgb, var(--brand-color) 12%, transparent);
      font-weight: 600;
    }

    .workspace-tab mat-icon {
      width: 16px;
      height: 16px;
      font-size: 16px;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProjectWorkspaceLayoutComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);
  private readonly projectContext = inject(ProjectContextService);
  private readonly destroyRef = inject(DestroyRef);

  readonly project = signal<ProjectModel | null>(null);
  readonly enabledModules = signal<string[]>(['summary', 'timeline', 'backlog', 'board', 'calendar', 'list']);
  readonly isStarred = signal(false);
  readonly tabs: WorkspaceTab[] = [
    { key: 'summary', label: 'Summary', icon: 'dashboard' },
    { key: 'timeline', label: 'Timeline', icon: 'timeline' },
    { key: 'backlog', label: 'Backlog', icon: 'view_list' },
    { key: 'board', label: 'Board', icon: 'view_kanban' },
    { key: 'calendar', label: 'Calendar', icon: 'calendar_month' },
    { key: 'list', label: 'List', icon: 'list' },
    { key: 'forms', label: 'Forms', icon: 'description' },
    { key: 'all-work', label: 'All work', icon: 'work' },
    { key: 'code', label: 'Code', icon: 'code' },
    { key: 'archived', label: 'Archived work items', icon: 'inventory_2' },
    { key: 'settings', label: 'Settings', icon: 'settings', adminOnly: true }
  ];

  readonly visibleTabs = computed(() => {
    const enabled = new Set(this.enabledModules());
    return this.tabs.filter((tab) => {
      if (tab.adminOnly && !this.isAdmin()) return false;
      if (tab.key === 'settings') return this.isAdmin();
      return enabled.has(tab.key);
    });
  });
  private loadSeq = 0;

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        map((params) => params.get('projectId') || ''),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((projectId) => {
        if (!projectId) return;
        this.projectContext.setProject(projectId);
        this.loadProjectContext(projectId);
      });
  }

  projectId(): string {
    return this.projectContext.currentProjectId() || this.route.snapshot.paramMap.get('projectId') || '';
  }

  trackTab(_: number, tab: WorkspaceTab): string {
    return tab.key;
  }

  toggleStar(): void {
    const next = !this.isStarred();
    this.api.patch<{ starred: boolean }>(`/projects/${this.projectId()}/star`, { starred: next }).subscribe({
      next: (response) => this.isStarred.set(!!response?.starred),
      error: () => undefined
    });
  }

  private isCurrentUserIn(userIds: string[]): boolean {
    const raw = localStorage.getItem('user');
    if (!raw) return false;
    try {
      const user = JSON.parse(raw) as { _id?: string; id?: string; userId?: string };
      const currentUserId = user._id || user.id || user.userId || '';
      return !!currentUserId && userIds.includes(currentUserId);
    } catch {
      return false;
    }
  }

  private isAdmin(): boolean {
    const raw = localStorage.getItem('user');
    if (!raw) return false;
    try {
      const user = JSON.parse(raw) as { role?: string };
      return user.role === 'ADMIN';
    } catch {
      return false;
    }
  }

  private loadProjectContext(projectId: string): void {
    const requestSeq = ++this.loadSeq;
    this.api.get<ProjectModel>(`/projects/${projectId}`).subscribe((project) => {
      if (requestSeq !== this.loadSeq) return;
      this.project.set(project);
      this.isStarred.set(this.isCurrentUserIn(project.starredBy || []));
    });

    this.api
      .get<ProjectConfigResponse>(`/projects/${projectId}/config`)
      .pipe(
        catchError(() => of({ enabledModules: [] } as ProjectConfigResponse)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((config) => {
        if (requestSeq !== this.loadSeq) return;
        this.enabledModules.set([...(config.enabledModules || [])]);
      });
  }
}
