import { Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';
import { adminGuard } from './guards/admin.guard';
import {
  issueAccessGuard,
  projectAccessChildGuard,
  projectAccessGuard,
  sprintAccessGuard
} from './guards/project-access.guard';

export const appRoutes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./modules/auth/login/login.component').then((m) => m.LoginComponent)
  },
  {
    path: 'signup',
    loadComponent: () => import('./modules/auth/signup/signup.component').then((m) => m.SignupComponent)
  },
  {
    path: 'access-denied',
    loadComponent: () =>
      import('./modules/auth/access-denied/access-denied.component').then((m) => m.AccessDeniedComponent)
  },
  {
    path: '',
    canActivate: [AuthGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./modules/dashboard/dashboard.component').then((m) => m.DashboardComponent)
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./modules/dashboard/dashboard.component').then((m) => m.DashboardComponent)
      },
      {
        path: 'organizations',
        loadComponent: () =>
          import('./modules/organizations/org-list/org-list.component').then((m) => m.OrgListComponent)
      },
      {
        path: 'projects',
        loadComponent: () =>
          import('./modules/projects/project-list/project-list.component').then((m) => m.ProjectListComponent)
      },
      {
        path: 'projects/:projectId',
        canActivate: [projectAccessGuard],
        canActivateChild: [projectAccessChildGuard],
        loadComponent: () =>
          import('./modules/projects/project-workspace/project-workspace-layout.component').then(
            (m) => m.ProjectWorkspaceLayoutComponent
          ),
        children: [
          {
            path: '',
            pathMatch: 'full',
            redirectTo: 'summary'
          },
          {
            path: 'summary',
            loadComponent: () =>
              import('./modules/projects/project-workspace/project-summary-page.component').then(
                (m) => m.ProjectSummaryPageComponent
              )
          },
          {
            path: 'backlog',
            loadComponent: () =>
              import('./modules/backlog/project-backlog/project-backlog.component').then(
                (m) => m.ProjectBacklogComponent
              )
          },
          {
            path: 'board',
            loadComponent: () =>
              import('./modules/board/kanban-board/kanban-board.component').then(
                (m) => m.KanbanBoardComponent
              )
          },
          {
            path: 'timeline',
            loadComponent: () =>
              import('./modules/projects/project-workspace/project-workspace-placeholder.component').then(
                (m) => m.ProjectWorkspacePlaceholderComponent
              ),
            data: { title: 'Timeline' }
          },
          {
            path: 'calendar',
            loadComponent: () =>
              import('./modules/projects/project-workspace/project-workspace-placeholder.component').then(
                (m) => m.ProjectWorkspacePlaceholderComponent
              ),
            data: { title: 'Calendar' }
          },
          {
            path: 'list',
            loadComponent: () =>
              import('./modules/issues/issue-list/issue-list.component').then((m) => m.IssueListComponent)
          },
          {
            path: 'forms',
            loadComponent: () =>
              import('./modules/projects/project-workspace/project-workspace-placeholder.component').then(
                (m) => m.ProjectWorkspacePlaceholderComponent
              ),
            data: { title: 'Forms' }
          },
          {
            path: 'all-work',
            loadComponent: () =>
              import('./modules/projects/project-workspace/project-workspace-placeholder.component').then(
                (m) => m.ProjectWorkspacePlaceholderComponent
              ),
            data: { title: 'All work' }
          },
          {
            path: 'code',
            loadComponent: () =>
              import('./modules/projects/project-workspace/project-workspace-placeholder.component').then(
                (m) => m.ProjectWorkspacePlaceholderComponent
              ),
            data: { title: 'Code' }
          },
          {
            path: 'archived',
            loadComponent: () =>
              import('./modules/projects/project-workspace/project-workspace-placeholder.component').then(
                (m) => m.ProjectWorkspacePlaceholderComponent
              ),
            data: { title: 'Archived work items' }
          },
          {
            path: 'settings/members',
            canActivate: [adminGuard],
            loadComponent: () =>
              import('./modules/projects/project-settings/project-members-settings.component').then(
                (m) => m.ProjectMembersSettingsComponent
              )
          },
          {
            path: 'settings',
            canActivate: [adminGuard],
            loadComponent: () =>
              import('./modules/projects/project-settings/project-settings.component').then(
                (m) => m.ProjectSettingsComponent
              )
          }
        ]
      },
      {
        path: 'backlog/:projectId',
        canActivate: [projectAccessGuard],
        loadComponent: () =>
          import('./modules/backlog/project-backlog/project-backlog.component').then(
            (m) => m.ProjectBacklogComponent
          )
      },
      {
        path: 'issues',
        loadComponent: () =>
          import('./modules/issues/issue-list/issue-list.component').then((m) => m.IssueListComponent)
      },
      {
        path: 'issues/new',
        loadComponent: () =>
          import('./modules/issues/create-issue/create-issue.component').then(
            (m) => m.CreateIssueComponent
          )
      },
      {
        path: 'issues/:id',
        canActivate: [issueAccessGuard],
        loadComponent: () =>
          import('./modules/issues/issue-detail/issue-detail.component').then((m) => m.IssueDetailComponent)
      },
      {
        path: 'board/:projectId',
        canActivate: [projectAccessGuard],
        loadComponent: () =>
          import('./modules/board/kanban-board/kanban-board.component').then((m) => m.KanbanBoardComponent)
      },
      {
        path: 'sprints/:projectId',
        canActivate: [projectAccessGuard],
        loadComponent: () =>
          import('./modules/sprints/sprint-board/sprint-board.component').then((m) => m.SprintBoardComponent)
      },
      {
        path: 'sprint/:id/planning',
        canActivate: [sprintAccessGuard],
        loadComponent: () =>
          import('./modules/sprints/sprint-planning/sprint-planning.component').then(
            (m) => m.SprintPlanningComponent
          )
      },
      {
        path: 'sprint/:id',
        canActivate: [sprintAccessGuard],
        loadComponent: () =>
          import('./modules/sprints/sprint-detail/sprint-detail.component').then(
            (m) => m.SprintDetailComponent
          )
      },
      {
        path: 'activity/:projectId',
        canActivate: [projectAccessGuard],
        loadComponent: () =>
          import('./modules/activity/activity-timeline/activity-timeline.component').then(
            (m) => m.ActivityTimelineComponent
          )
      },
      {
        path: 'notifications',
        loadComponent: () =>
          import('./modules/notifications/notification-center/notification-center.component').then(
            (m) => m.NotificationCenterComponent
          )
      },
      {
        path: 'analytics/:projectId',
        canActivate: [projectAccessGuard],
        loadComponent: () =>
          import('./modules/analytics/project-dashboard/project-dashboard.component').then(
            (m) => m.ProjectDashboardComponent
          )
      },
      {
        path: 'attachments',
        loadComponent: () =>
          import('./modules/attachments/attachment-list/attachment-list.component').then(
            (m) => m.AttachmentListComponent
          )
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./modules/settings/settings-page/settings-page.component').then(
            (m) => m.SettingsPageComponent
          )
      },
      {
        path: 'settings/users',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./modules/settings/user-management/user-management-page.component').then(
            (m) => m.UserManagementPageComponent
          )
      },
      { path: 'settings/theme', redirectTo: 'settings' },
      { path: 'settings/language', redirectTo: 'settings' }
    ]
  }
];
