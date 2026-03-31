import { BreakpointObserver } from '@angular/cdk/layout';
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { MatSidenavModule } from '@angular/material/sidenav';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './core/services/auth.service';
import { BackgroundSyncService } from './core/services/background-sync.service';
import { NotificationPreferencesService } from './core/services/notification-preferences.service';
import { PwaService } from './core/services/pwa.service';
import { SocketService } from './core/services/socket.service';
import { UserSettingsService } from './core/services/user-settings.service';
import { MobileNavigationDrawerComponent } from './shared/components/mobile-navigation-drawer.component';
import { SidebarNavigationComponent } from './shared/components/sidebar-navigation.component';
import { TopHeaderComponent } from './shared/components/top-header.component';
import { NavigationItem } from './shared/models/navigation.model';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    MatSidenavModule,
    RouterOutlet,
    TopHeaderComponent,
    SidebarNavigationComponent,
    MobileNavigationDrawerComponent
  ],
  template: `
    <ng-container *ngIf="!isAuthRoute(); else authShell">
      <div class="app-shell">
        <app-top-header
          [isMobile]="isMobile()"
          [isTablet]="isTablet()"
          [canCollapseSidebar]="!isMobile()"
          [sidebarCollapsed]="sidebarCollapsed()"
          [canInstall]="pwaService.canInstall()"
          (menuToggle)="toggleMobileDrawer()"
          (collapseToggle)="toggleSidebar()"
          (installClick)="installPwa()"
        />

        <mat-sidenav-container class="layout-shell">
          <mat-sidenav
            [mode]="isMobile() ? 'over' : 'side'"
            [opened]="isMobile() ? mobileDrawerOpened() : true"
            [disableClose]="!isMobile()"
            class="app-sidenav"
            [class.compact]="!isMobile() && sidebarCollapsed()"
            (closedStart)="mobileDrawerOpened.set(false)"
          >
            <app-mobile-navigation-drawer
              *ngIf="isMobile()"
              [items]="navigation"
              (itemSelected)="closeMobileDrawer()"
            />
            <app-sidebar-navigation
              *ngIf="!isMobile()"
              [items]="navigation"
              [compact]="sidebarCollapsed()"
            />
          </mat-sidenav>

          <mat-sidenav-content>
            <div class="layout" [class.mobile]="isMobile()">
              <router-outlet />
            </div>
          </mat-sidenav-content>
        </mat-sidenav-container>
      </div>
    </ng-container>

    <ng-template #authShell>
      <div class="auth-shell">
        <router-outlet />
      </div>
    </ng-template>
  `
})
export class AppComponent implements OnInit {
  private static readonly SIDEBAR_COMPACT_KEY = 'sidebarCompactMode';
  private readonly authService = inject(AuthService);
  private readonly socketService = inject(SocketService);
  readonly pwaService = inject(PwaService);
  private readonly backgroundSyncService = inject(BackgroundSyncService);
  private readonly notificationPreferencesService = inject(NotificationPreferencesService);
  private readonly userSettingsService = inject(UserSettingsService);
  private readonly breakpointObserver = inject(BreakpointObserver);
  private readonly router = inject(Router);
  readonly isMobile = signal(false);
  readonly isTablet = signal(false);
  readonly sidebarCollapsed = signal(false);
  readonly mobileDrawerOpened = signal(false);
  readonly isAuthRoute = signal(false);
  readonly navigation: NavigationItem[] = [
    { labelKey: 'NAV.DASHBOARD', icon: 'dashboard', route: '/' },
    { labelKey: 'NAV.PROJECTS', icon: 'folder', route: '/projects' },
    { labelKey: 'NAV.BACKLOG', icon: 'format_list_bulleted', route: '/backlog/default' },
    { labelKey: 'NAV.ISSUES', icon: 'bug_report', route: '/issues' },
    { labelKey: 'NAV.BOARD', icon: 'view_kanban', route: '/board/default' },
    { labelKey: 'NAV.SPRINTS', icon: 'timeline', route: '/sprints/default' },
    { labelKey: 'NAV.NOTIFICATIONS', icon: 'notifications', route: '/notifications' },
    { labelKey: 'NAV.ANALYTICS', icon: 'analytics', route: '/analytics/default' },
    { labelKey: 'NAV.SETTINGS', icon: 'settings', route: '/settings' }
  ];

  ngOnInit(): void {
    this.loadSidebarPreference();
    this.notificationPreferencesService.init();
    this.authService.bootstrapSession().subscribe(() => {
      this.userSettingsService.init().subscribe();
      if (this.authService.isAuthenticated()) {
        this.socketService.connect();
      }
    });
    this.pwaService.init();
    this.backgroundSyncService.init();
    this.setAuthRoute(this.router.url);
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.setAuthRoute(event.urlAfterRedirects));
    this.breakpointObserver.observe('(max-width: 768px)').subscribe((state) => {
      this.isMobile.set(state.matches);
      if (!state.matches) this.mobileDrawerOpened.set(false);
    });
    this.breakpointObserver.observe('(min-width: 769px) and (max-width: 1199px)').subscribe((state) => {
      this.isTablet.set(state.matches);
    });
  }

  toggleSidebar(): void {
    if (this.isMobile()) return;
    const next = !this.sidebarCollapsed();
    this.sidebarCollapsed.set(next);
    localStorage.setItem(AppComponent.SIDEBAR_COMPACT_KEY, String(next));
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    setTimeout(() => window.dispatchEvent(new Event('resize')), 200);
  }

  toggleMobileDrawer(): void {
    if (!this.isMobile()) return;
    this.mobileDrawerOpened.set(!this.mobileDrawerOpened());
  }

  closeMobileDrawer(): void {
    this.mobileDrawerOpened.set(false);
  }

  installPwa(): void {
    this.pwaService.promptInstall();
  }

  private setAuthRoute(url: string): void {
    this.isAuthRoute.set(url.startsWith('/login') || url.startsWith('/signup'));
  }

  private loadSidebarPreference(): void {
    const stored = localStorage.getItem(AppComponent.SIDEBAR_COMPACT_KEY);
    if (!stored) return;
    this.sidebarCollapsed.set(stored === 'true');
  }
}
