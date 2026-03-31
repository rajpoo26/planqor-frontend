import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, EventEmitter, Input, OnInit, Output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { ApiService } from '../../core/services/api.service';
import { ProjectContextService } from '../../core/services/project-context.service';
import { WorkspaceAccessService } from '../../core/services/workspace-access.service';
import { NavigationItem } from '../models/navigation.model';

interface SidebarProject {
  _id: string;
  name: string;
  icon?: string;
}

@Component({
  selector: 'app-sidebar-navigation',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    MatIconModule,
    MatTooltipModule,
    TranslateModule
  ],
  template: `
    <nav class="sidebar-nav" [class.sidebar-nav--compact]="compact">
      <section class="nav-section">
        <h4 *ngIf="!compact">For you</h4>
        <a
          *ngFor="let item of forYouItems; trackBy: trackByRoute"
          class="nav-item"
          [routerLink]="item.route"
          routerLinkActive="nav-item--active"
          [routerLinkActiveOptions]="{ exact: item.route === '/dashboard' }"
          [matTooltip]="compact ? item.labelKey : ''"
          matTooltipPosition="right"
          (click)="selected.emit()"
        >
          <mat-icon class="nav-icon">{{ item.icon }}</mat-icon>
          <span class="nav-label" *ngIf="!compact">{{ item.labelKey }}</span>
        </a>
      </section>

      <section class="nav-section" *ngIf="workspace().hasOrganizationAccess && workspace().hasProjects">
        <h4 *ngIf="!compact">Recent</h4>
        <button
          type="button"
          class="nav-item nav-item--button"
          *ngFor="let project of recentProjects(); trackBy: trackByProject"
          [matTooltip]="compact ? project.name : ''"
          matTooltipPosition="right"
          (click)="openProjectBoard(project._id)"
        >
          <mat-icon class="nav-icon">folder</mat-icon>
          <span class="nav-label" *ngIf="!compact">{{ project.name }}</span>
        </button>
      </section>

      <section class="nav-section" *ngIf="workspace().hasOrganizationAccess && workspace().hasProjects">
        <h4 *ngIf="!compact">Starred</h4>
        <button
          type="button"
          class="nav-item nav-item--button"
          *ngFor="let project of starredProjects(); trackBy: trackByProject"
          [matTooltip]="compact ? project.name : ''"
          matTooltipPosition="right"
          (click)="openProjectBoard(project._id)"
        >
          <mat-icon class="nav-icon">star</mat-icon>
          <span class="nav-label" *ngIf="!compact">{{ project.name }}</span>
        </button>
      </section>

      <section class="nav-section" *ngIf="workspace().hasOrganizationAccess && workspace().hasProjects">
        <h4 *ngIf="!compact">Projects</h4>
        <button
          type="button"
          class="nav-item nav-item--button"
          *ngFor="let project of projects(); trackBy: trackByProject"
          [matTooltip]="compact ? project.name : ''"
          matTooltipPosition="right"
          (click)="openProjectBoard(project._id)"
        >
          <mat-icon class="nav-icon">workspaces</mat-icon>
          <span class="nav-label" *ngIf="!compact">{{ project.name }}</span>
        </button>
      </section>

      <section class="nav-section empty-state" *ngIf="!workspace().hasOrganizationAccess && !compact">
        <h4>Workspace</h4>
        <p class="muted">No organization access.</p>
        <a class="nav-item" [routerLink]="['/organizations']">
          <mat-icon class="nav-icon">group_add</mat-icon>
          <span class="nav-label">Join organization</span>
        </a>
        <a class="nav-item" [routerLink]="['/organizations']">
          <mat-icon class="nav-icon">add_business</mat-icon>
          <span class="nav-label">Create organization</span>
        </a>
      </section>

      <section
        class="nav-section empty-state"
        *ngIf="workspace().hasOrganizationAccess && !workspace().hasProjects && !compact"
      >
        <h4>Projects</h4>
        <p class="muted">No project access.</p>
        <a class="nav-item" [routerLink]="['/projects']">
          <mat-icon class="nav-icon">folder_open</mat-icon>
          <span class="nav-label">Open projects</span>
        </a>
      </section>
    </nav>
  `,
  styles: [
    `
      .sidebar-nav {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 8px;
      }

      .nav-section h4 {
        margin: 2px 10px;
        font-size: 11px;
        color: var(--muted-color);
        text-transform: uppercase;
        letter-spacing: 0.05em;
        font-weight: 700;
      }

      .nav-item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px 12px;
        border-radius: 6px;
        text-decoration: none;
        color: var(--sidebar-text);
        font-size: 0.875rem;
        font-weight: 500;
        transition: background 100ms ease;
        white-space: nowrap;
        overflow: hidden;
      }

      .nav-item--button {
        width: 100%;
        border: 0;
        background: transparent;
        text-align: left;
        font-family: inherit;
      }

      .nav-item:hover {
        background: var(--sidebar-hover);
      }

      .nav-item--active {
        background: var(--sidebar-active) !important;
        color: var(--sidebar-active-text);
        font-weight: 600;
      }

      .nav-icon {
        flex-shrink: 0;
        font-size: 20px;
        width: 20px;
        height: 20px;
      }

      .nav-label {
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .sidebar-nav--compact .nav-item {
        justify-content: center;
        padding: 10px;
      }

      .empty-state .muted {
        color: var(--muted-color);
        font-size: 12px;
        margin: 0 10px 8px;
      }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SidebarNavigationComponent implements OnInit {
  readonly forYouItems: NavigationItem[] = [{ labelKey: 'For you', icon: 'home', route: '/dashboard' }];
  readonly recentProjects = signal<SidebarProject[]>([]);
  readonly starredProjects = signal<SidebarProject[]>([]);
  readonly projects = signal<SidebarProject[]>([]);
  readonly workspace = signal<{ hasOrganizationAccess: boolean; hasProjects: boolean }>({
    hasOrganizationAccess: true,
    hasProjects: true
  });

  constructor(
    private readonly api: ApiService,
    private readonly router: Router,
    private readonly projectContext: ProjectContextService,
    private readonly workspaceAccess: WorkspaceAccessService,
    private readonly destroyRef: DestroyRef
  ) {}

  ngOnInit(): void {
    this.workspaceAccess.workspaceState$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((state) => {
      this.workspace.set({
        hasOrganizationAccess: !!state?.hasOrganizationAccess,
        hasProjects: !!state?.hasProjects
      });
      if (!state?.hasOrganizationAccess || !state?.hasProjects) {
        this.recentProjects.set([]);
        this.starredProjects.set([]);
        this.projects.set([]);
        return;
      }
      this.reloadProjectSections();
    });
    this.workspaceAccess.ensureLoaded();
  }

  @Input() items: NavigationItem[] = [];
  @Input() compact = false;
  @Output() selected = new EventEmitter<void>();

  trackByRoute(_index: number, item: NavigationItem): string {
    return item.route;
  }

  trackByProject(_index: number, item: SidebarProject): string {
    return item._id;
  }

  openProjectBoard(projectId: string): void {
    this.projectContext.setProject(projectId);
    this.router.navigate(['/projects', projectId, 'board']);
    this.selected.emit();
  }

  private reloadProjectSections() {
    this.api.get<SidebarProject[]>('/users/me/recent-projects').subscribe({
      next: (rows) => this.recentProjects.set(rows || []),
      error: () => this.recentProjects.set([])
    });
    this.api.get<SidebarProject[]>('/users/me/starred-projects').subscribe({
      next: (rows) => this.starredProjects.set(rows || []),
      error: () => this.starredProjects.set([])
    });
    this.api.get<SidebarProject[]>('/projects').subscribe({
      next: (rows) =>
        this.projects.set(
          (rows || []).map((project) => ({
            _id: project._id,
            name: project.name,
            icon: project.icon
          }))
        ),
      error: () => this.projects.set([])
    });
  }
}
