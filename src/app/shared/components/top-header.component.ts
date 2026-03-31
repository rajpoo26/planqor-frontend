import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, EventEmitter, Input, OnInit, Output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { ThemeService } from '../../core/services/theme.service';
import { WorkspaceAccessService } from '../../core/services/workspace-access.service';
import { QuickCreateIssueDialogComponent } from '../dialogs/quick-create-issue-dialog.component';
import { AppAvatarComponent } from '../ui/components/app-avatar.component';

@Component({
  selector: 'app-top-header',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatBadgeModule,
    RouterLink,
    TranslateModule,
    AppAvatarComponent
  ],
  template: `
    <mat-toolbar class="topbar">
      <button mat-icon-button *ngIf="isMobile" (click)="menuToggle.emit()">
        <mat-icon>menu</mat-icon>
      </button>
      <button
        mat-icon-button
        *ngIf="canCollapseSidebar && !isMobile"
        class="sidebar-toggle-btn"
        (click)="collapseToggle.emit()"
        [attr.aria-label]="sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
      >
        <mat-icon>{{ sidebarCollapsed ? 'menu_open' : 'menu' }}</mat-icon>
      </button>

      <span class="brand-title">Planqor</span>

      <div class="search-box" *ngIf="!isMobile">
        <mat-icon class="search-icon">search</mat-icon>
        <input class="search-input" [placeholder]="'HEADER.SEARCH' | translate" />
      </div>

      <span class="spacer"></span>

      <button mat-flat-button color="primary" class="create-btn" *ngIf="!isMobile && canCreateIssue" (click)="openQuickCreateIssue()">
        <mat-icon>add</mat-icon> {{ 'HEADER.CREATE' | translate }}
      </button>
      <button mat-icon-button *ngIf="isMobile && canCreateIssue" aria-label="Create issue" (click)="openQuickCreateIssue()">
        <mat-icon>add</mat-icon>
      </button>

      <button mat-icon-button *ngIf="canInstall" (click)="installClick.emit()">
        <mat-icon>install_mobile</mat-icon>
      </button>
      <button mat-icon-button (click)="themeService.toggleMode()">
        <mat-icon>{{ themeService.mode() === 'dark' ? 'light_mode' : 'dark_mode' }}</mat-icon>
      </button>
      <button
        mat-icon-button
        routerLink="/notifications"
        [matBadge]="notificationService.unreadCount()"
        [matBadgeHidden]="notificationService.unreadCount() === 0"
        matBadgeSize="small"
        matBadgeColor="warn"
      >
        <mat-icon>notifications_none</mat-icon>
      </button>
      <button mat-icon-button [matMenuTriggerFor]="profileMenu">
        <app-avatar [name]="userName" [size]="28" />
      </button>

      <mat-menu #profileMenu="matMenu">
        <button mat-menu-item routerLink="/settings">
          <mat-icon>settings</mat-icon>
          <span>{{ 'NAV.SETTINGS' | translate }}</span>
        </button>
        <button mat-menu-item (click)="logout()">
          <mat-icon>logout</mat-icon>
          <span>{{ 'HEADER.LOGOUT' | translate }}</span>
        </button>
      </mat-menu>
    </mat-toolbar>
  `,
  styles: [
    `
      .brand-title {
        font-weight: 700;
        font-size: 1rem;
        margin: 0 12px 0 4px;
        color: var(--brand-color);
      }

      .sidebar-toggle-btn {
        margin-right: 2px;
      }

      .search-box {
        display: flex;
        align-items: center;
        gap: 6px;
        background: color-mix(in srgb, var(--border-color) 50%, transparent);
        border-radius: 6px;
        padding: 4px 10px;
        width: min(400px, 36vw);
      }

      .search-icon {
        color: var(--muted-color);
        font-size: 18px;
        width: 18px;
        height: 18px;
      }

      .search-input {
        background: transparent;
        border: none;
        color: var(--text-color);
        font-size: 0.8125rem;
        padding: 2px 0;
        margin: 0;
        outline: none;
      }

      .create-btn {
        font-size: 0.8125rem;
        line-height: 32px;
        height: 32px;
        margin-right: 4px;
      }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TopHeaderComponent implements OnInit {
  constructor(
    public readonly notificationService: NotificationService,
    public readonly themeService: ThemeService,
    private readonly workspaceAccess: WorkspaceAccessService,
    private readonly authService: AuthService,
    private readonly dialog: MatDialog,
    private readonly destroyRef: DestroyRef
  ) {}

  @Input() isMobile = false;
  @Input() isTablet = false;
  @Input() canCollapseSidebar = false;
  @Input() sidebarCollapsed = false;
  @Input() canInstall = false;
  @Output() menuToggle = new EventEmitter<void>();
  @Output() collapseToggle = new EventEmitter<void>();
  @Output() installClick = new EventEmitter<void>();
  readonly hasProjectAccess = signal(true);

  ngOnInit(): void {
    this.workspaceAccess.workspaceState$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((state) => {
      this.hasProjectAccess.set(!!state?.hasOrganizationAccess && !!state?.hasProjects);
    });
    this.workspaceAccess.ensureLoaded();
  }

  get userName(): string {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      return user.name || 'User';
    } catch {
      return 'User';
    }
  }

  get canCreateIssue(): boolean {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}') as { role?: string };
      return user.role !== 'VIEWER' && this.hasProjectAccess();
    } catch {
      return false;
    }
  }

  logout(): void {
    this.authService.logout().subscribe(() => {
      location.assign('/login');
    });
  }

  openQuickCreateIssue(): void {
    this.dialog.open(QuickCreateIssueDialogComponent, { width: '520px' });
  }
}
