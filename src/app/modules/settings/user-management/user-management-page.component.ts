import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { catchError, forkJoin, of, timeout } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { OrganizationMemberModel, OrganizationMemberRole } from '../../../shared/models/organization-member.model';
import { ProjectModel } from '../../../shared/models/project.model';
import { ProjectMemberModel } from '../../../shared/models/project-member.model';
import { AppAvatarComponent } from '../../../shared/ui/components/app-avatar.component';
import { AppCardComponent } from '../../../shared/ui/components/app-card.component';
import { AppPageHeaderComponent } from '../../../shared/ui/components/app-page-header.component';
import {
  InviteUserDialogComponent,
  InviteUserDialogResult
} from './invite-user-dialog.component';

@Component({
  selector: 'app-user-management-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    AppPageHeaderComponent,
    AppCardComponent,
    AppAvatarComponent
  ],
  template: `
    <app-page-header title="User management" subtitle="Manage members, roles, and project access">
      <button mat-flat-button color="primary" (click)="openInviteDialog()">
        <mat-icon>person_add</mat-icon>
        Invite user
      </button>
    </app-page-header>

    <app-card title="Members">
      <p *ngIf="loading()" class="info-text">Loading members…</p>
      <p *ngIf="errorMessage()" class="error-text">{{ errorMessage() }}</p>
      <div class="members-table-wrap" *ngIf="!loading()">
        <table class="members-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Role</th>
              <th>Projects</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let member of members(); trackBy: trackMember">
              <td>
                <div class="member-user">
                  <app-avatar [name]="member.name" [size]="24" />
                  <span>{{ member.name }}</span>
                </div>
              </td>
              <td>{{ member.email }}</td>
              <td>
                <mat-select
                  [value]="member.role"
                  (selectionChange)="onRoleChange(member, $event.value)"
                  [disabled]="!canManageUsers()"
                >
                  <mat-option *ngFor="let role of roles" [value]="role">{{ role }}</mat-option>
                </mat-select>
              </td>
              <td>
                <mat-select
                  multiple
                  [value]="projectAccessMap()[member.userId] || emptyArray"
                  (selectionChange)="onProjectAccessChange(member, $event.value)"
                  [compareWith]="compareIds"
                  [disabled]="!canManageUsers()"
                >
                  <mat-option *ngFor="let project of projects()" [value]="project._id">
                    {{ project.name }}
                  </mat-option>
                </mat-select>
              </td>
              <td>
                <button mat-button color="warn" (click)="removeMember(member)" [disabled]="!canManageUsers()">
                  Remove
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </app-card>
  `,
  styles: [`
    .error-text {
      margin: 0 0 var(--space-2);
      color: #bf2600;
      font-size: var(--font-sm);
      font-weight: 500;
    }
    .info-text {
      margin: 0 0 var(--space-2);
      color: var(--muted-color);
      font-size: var(--font-sm);
    }
    .members-table-wrap { overflow-x: auto; }
    .members-table {
      width: 100%;
      border-collapse: collapse;
      min-width: 760px;
    }
    .members-table th,
    .members-table td {
      padding: var(--space-2);
      border-bottom: 1px solid var(--border-color);
      text-align: left;
      vertical-align: middle;
      font-size: var(--font-sm);
    }
    .members-table th {
      color: var(--muted-color);
      text-transform: uppercase;
      letter-spacing: 0.04em;
      font-size: var(--font-xs);
      font-weight: 700;
    }
    .member-user {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UserManagementPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly dialog = inject(MatDialog);

  readonly members = signal<OrganizationMemberModel[]>([]);
  readonly projects = signal<ProjectModel[]>([]);
  readonly roles: OrganizationMemberRole[] = ['ADMIN', 'MANAGER', 'MEMBER', 'DEVELOPER', 'VIEWER'];
  readonly projectAccessMap = signal<Record<string, string[]>>({});
  readonly membershipIdByProjectUser = signal<Record<string, string>>({});
  readonly errorMessage = signal('');
  readonly loading = signal(true);
  readonly currentUser = signal<{ organizationId: string; role: string }>({
    organizationId: '',
    role: 'VIEWER'
  });

  readonly emptyArray: string[] = [];
  compareIds = (a: string, b: string) => a === b;

  ngOnInit(): void {
    this.bootstrapCurrentUser();
  }

  canManageUsers(): boolean {
    return this.currentUser().role === 'ADMIN';
  }

  trackMember(_: number, member: OrganizationMemberModel): string {
    return member._id;
  }

  openInviteDialog(): void {
    const ref = this.dialog.open(InviteUserDialogComponent, {
      width: '520px',
      data: { projects: this.projects() }
    });
    ref.afterClosed().subscribe((result: InviteUserDialogResult | undefined) => {
      if (!result) return;
      this.errorMessage.set('');
      const organizationId = this.currentUser().organizationId;
      this.api
        .post<OrganizationMemberModel>(`/organizations/${organizationId}/invite`, {
          email: (result.email || '').trim().toLowerCase(),
          role: result.role
        })
        .subscribe({
          next: (invited) => {
            const projectIds = Array.from(new Set(result.projectIds || []));
            if (!projectIds.length || !invited?.userId) {
              this.loadData();
              return;
            }
            this.assignUserToProjects(invited.userId, projectIds, invited.role || result.role);
          },
          error: () => {
            this.errorMessage.set('Invite failed. Ensure the user exists and belongs to this organization.');
          }
        });
    });
  }

  onRoleChange(member: OrganizationMemberModel, role: OrganizationMemberRole): void {
    if (!this.canManageUsers() || role === member.role) return;
    const organizationId = this.currentUser().organizationId;
    this.api
      .patch(`/organizations/${organizationId}/members/${member.memberId || member._id}`, { role })
      .subscribe({
        next: () => {
          const map = this.membershipIdByProjectUser();
          const userProjects = this.projectAccessMap()[member.userId] || [];
          const updates = userProjects
            .map((projectId) => {
              const mid = map[this.projectUserKey(projectId, member.userId)];
              return mid ? this.api.patch(`/projects/${projectId}/members/${mid}`, { role: this.toProjectRole(role) }) : null;
            })
            .filter(Boolean) as Array<ReturnType<ApiService['patch']>>;
          if (!updates.length) { this.loadData(); return; }
          forkJoin(updates).subscribe({
            next: () => this.loadData(),
            error: () => this.errorMessage.set('Role updated, but project role sync failed.')
          });
        },
        error: () => this.errorMessage.set('Unable to update member role.')
      });
  }

  onProjectAccessChange(member: OrganizationMemberModel, projectIds: string[]): void {
    if (!this.canManageUsers()) return;
    const current = this.projectAccessMap()[member.userId] || [];
    const next = Array.from(new Set((projectIds || []).filter(Boolean)));
    const toAdd = next.filter((pid) => !current.includes(pid));
    const toRemove = current.filter((pid) => !next.includes(pid));
    if (!toAdd.length && !toRemove.length) return;
    const map = this.membershipIdByProjectUser();
    const calls = [
      ...toAdd.map((pid) =>
        this.api.post(`/projects/${pid}/members`, { userId: member.userId, role: this.toProjectRole(member.role) })
      ),
      ...toRemove
        .map((pid) => {
          const mid = map[this.projectUserKey(pid, member.userId)];
          return mid ? this.api.delete(`/projects/${pid}/members/${mid}`) : null;
        })
        .filter(Boolean) as Array<ReturnType<ApiService['delete']>>
    ];
    if (!calls.length) return;
    this.errorMessage.set('');
    forkJoin(calls).subscribe({
      next: () => this.loadProjectAccess(),
      error: () => this.errorMessage.set('Failed to update project access for this member.')
    });
  }

  removeMember(member: OrganizationMemberModel): void {
    if (!this.canManageUsers()) return;
    const organizationId = this.currentUser().organizationId;
    this.api
      .delete(`/organizations/${organizationId}/members/${member.memberId || member._id}`)
      .subscribe({
        next: () => this.loadData(),
        error: () => this.errorMessage.set('Failed to remove member.')
      });
  }

  private loadData(): void {
    this.errorMessage.set('');
    this.loading.set(true);
    const organizationId = this.currentUser().organizationId;
    if (!organizationId) { this.loading.set(false); return; }

    forkJoin({
      projects: this.api.get<ProjectModel[]>('/projects').pipe(timeout(15000), catchError(() => of([] as ProjectModel[]))),
      members: this.api.get<OrganizationMemberModel[]>(`/organizations/${organizationId}/members`).pipe(timeout(15000), catchError(() => of([] as OrganizationMemberModel[])))
    }).subscribe({
      next: ({ projects, members }) => {
        this.projects.set(projects || []);
        this.members.set(members || []);
        this.loading.set(false);
        this.loadProjectAccess();
      },
      error: () => {
        this.errorMessage.set('Unable to load data.');
        this.loading.set(false);
      }
    });
  }

  private loadProjectAccess(): void {
    const projects = this.projects();
    if (!projects.length) {
      this.projectAccessMap.set({});
      this.membershipIdByProjectUser.set({});
      return;
    }
    const calls = projects.map((project) =>
      this.api
        .get<ProjectMemberModel[]>(`/projects/${project._id}/members`)
        .pipe(timeout(15000), catchError(() => of([] as ProjectMemberModel[])))
    );
    forkJoin(calls).subscribe((allMembers) => {
      const accessByUser: Record<string, string[]> = {};
      const membershipIds: Record<string, string> = {};
      allMembers.forEach((projectMembers, idx) => {
        const projectId = projects[idx]?._id;
        (projectMembers || []).forEach((pm) => {
          if (!projectId || pm.status === 'REMOVED') return;
          if (!accessByUser[pm.userId]) accessByUser[pm.userId] = [];
          if (!accessByUser[pm.userId].includes(projectId)) {
            accessByUser[pm.userId].push(projectId);
          }
          membershipIds[this.projectUserKey(projectId, pm.userId)] = pm._id;
        });
      });
      this.projectAccessMap.set(accessByUser);
      this.membershipIdByProjectUser.set(membershipIds);
    });
  }

  private assignUserToProjects(userId: string, projectIds: string[], role: OrganizationMemberRole): void {
    const calls = projectIds.map((pid) =>
      this.api.post(`/projects/${pid}/members`, { userId, role: this.toProjectRole(role) })
    );
    if (!calls.length) { this.loadData(); return; }
    forkJoin(calls).subscribe({
      next: () => this.loadData(),
      error: () => this.errorMessage.set('User invited, but assigning project access failed.')
    });
  }

  private projectUserKey(projectId: string, userId: string): string {
    return `${projectId}:${userId}`;
  }

  private toProjectRole(role: OrganizationMemberRole): 'ADMIN' | 'MANAGER' | 'MEMBER' | 'VIEWER' {
    if (role === 'ADMIN') return 'ADMIN';
    if (role === 'MANAGER') return 'MANAGER';
    if (role === 'VIEWER') return 'VIEWER';
    return 'MEMBER';
  }

  private bootstrapCurrentUser(): void {
    const fallback = this.readCurrentUser();
    if (fallback.organizationId) {
      this.currentUser.set(fallback);
    }
    this.api.get<{ organizationId?: string; role?: string }>('/users/me').pipe(timeout(15000)).subscribe({
      next: (user) => {
        this.currentUser.set({
          organizationId: user?.organizationId || fallback.organizationId,
          role: user?.role || fallback.role
        });
        this.loadData();
      },
      error: () => {
        this.currentUser.set(fallback);
        this.loadData();
      }
    });
  }

  private readCurrentUser(): { organizationId: string; role: string } {
    try {
      const parsed = JSON.parse(localStorage.getItem('user') || '{}') as { organizationId?: string; role?: string };
      return { organizationId: parsed.organizationId || '', role: parsed.role || 'VIEWER' };
    } catch {
      return { organizationId: '', role: 'VIEWER' };
    }
  }
}
