import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { distinctUntilChanged, filter, map, merge, EMPTY } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { ProjectContextService } from '../../../core/services/project-context.service';
import { OrganizationMemberModel } from '../../../shared/models/organization-member.model';
import { ProjectMemberModel } from '../../../shared/models/project-member.model';
import { AppCardComponent } from '../../../shared/ui/components/app-card.component';
import { AppPageHeaderComponent } from '../../../shared/ui/components/app-page-header.component';

@Component({
  selector: 'app-project-members-settings',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    AppPageHeaderComponent,
    AppCardComponent
  ],
  template: `
    <app-page-header title="Project members" subtitle="Manage project-level member access">
      <button mat-stroked-button [routerLink]="['/projects', resolvedProjectId, 'settings']">
        <mat-icon>arrow_back</mat-icon>
        Back to settings
      </button>
    </app-page-header>

    <app-card title="Invite member">
      <div class="invite-row">
        <select [(ngModel)]="inviteUserId">
          <option value="">Select user</option>
          <option *ngFor="let user of organizationUsers(); trackBy: trackByUserId" [value]="user.userId">
            {{ user.name }} ({{ user.email }})
          </option>
        </select>
        <select [(ngModel)]="inviteRole">
          <option value="ADMIN">ADMIN</option>
          <option value="MANAGER">MANAGER</option>
          <option value="MEMBER">MEMBER</option>
          <option value="VIEWER">VIEWER</option>
        </select>
        <button mat-flat-button color="primary" (click)="invite()" [disabled]="!inviteUserId">Invite</button>
      </div>
    </app-card>

    <app-card title="Members">
      <table class="members-table" *ngIf="members().length; else empty">
        <thead>
          <tr>
            <th>Avatar</th>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let member of members(); trackBy: trackByMemberId">
            <td>
              <div class="avatar">{{ initials(member.name) }}</div>
            </td>
            <td>{{ member.name }}</td>
            <td>{{ member.email }}</td>
            <td>
              <select [ngModel]="member.role" (ngModelChange)="changeRole(member, $event)">
                <option value="ADMIN">ADMIN</option>
                <option value="MANAGER">MANAGER</option>
                <option value="MEMBER">MEMBER</option>
                <option value="VIEWER">VIEWER</option>
              </select>
            </td>
            <td>
              <button mat-button color="warn" (click)="remove(member)">Remove</button>
            </td>
          </tr>
        </tbody>
      </table>
      <ng-template #empty>
        <p class="muted">No project members found.</p>
      </ng-template>
    </app-card>
  `,
  styles: [`
    .invite-row {
      display: grid;
      grid-template-columns: 1fr 180px auto;
      gap: var(--space-2);
      align-items: center;
    }

    .members-table {
      width: 100%;
      border-collapse: collapse;
    }

    .members-table th,
    .members-table td {
      border-bottom: 1px solid var(--border-color);
      padding: 10px;
      text-align: left;
    }

    .avatar {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 700;
      background: color-mix(in srgb, var(--brand-color) 20%, transparent);
      color: var(--brand-color);
      border: 1px solid color-mix(in srgb, var(--brand-color) 45%, var(--border-color));
    }

    .muted {
      color: var(--muted-color);
      font-size: var(--font-sm);
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProjectMembersSettingsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly projectContext = inject(ProjectContextService);
  private readonly destroyRef = inject(DestroyRef);
  resolvedProjectId = '';

  readonly members = signal<ProjectMemberModel[]>([]);
  readonly organizationUsers = signal<OrganizationMemberModel[]>([]);

  inviteUserId = '';
  inviteRole: ProjectMemberModel['role'] = 'MEMBER';

  ngOnInit(): void {
    const ownParam$ = this.route.paramMap.pipe(map((p) => p.get('projectId') || ''));
    const parentParam$ = this.route.parent
      ? this.route.parent.paramMap.pipe(map((p) => p.get('projectId') || ''))
      : EMPTY;

    merge(ownParam$, parentParam$)
      .pipe(
        filter((id) => !!id),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((id) => {
        this.resolvedProjectId = id;
        this.loadAll();
      });

    if (!this.resolvedProjectId) {
      this.resolvedProjectId = this.projectContext.currentProjectId() || '';
      if (this.resolvedProjectId) this.loadAll();
    }
  }

  trackByMemberId(_: number, member: ProjectMemberModel): string {
    return member._id;
  }

  trackByUserId(_: number, member: OrganizationMemberModel): string {
    return member.userId;
  }

  invite(): void {
    if (!this.inviteUserId || !this.resolvedProjectId) return;
    this.api
      .post(`/projects/${this.resolvedProjectId}/members`, { userId: this.inviteUserId, role: this.inviteRole })
      .subscribe(() => {
        this.inviteUserId = '';
        this.loadMembers();
      });
  }

  changeRole(member: ProjectMemberModel, role: string): void {
    this.api.patch(`/projects/${this.resolvedProjectId}/members/${member._id}`, { role }).subscribe(() => {
      this.loadMembers();
    });
  }

  remove(member: ProjectMemberModel): void {
    this.api.delete(`/projects/${this.resolvedProjectId}/members/${member._id}`).subscribe(() => {
      this.loadMembers();
    });
  }

  initials(name: string): string {
    return (name || '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('');
  }

  projectId(): string {
    return this.resolvedProjectId;
  }

  private loadAll(): void {
    if (!this.resolvedProjectId) return;
    this.loadMembers();
    const organizationId = this.readOrganizationId();
    if (!organizationId) return;
    this.api
      .get<OrganizationMemberModel[]>(`/organizations/${organizationId}/members`)
      .subscribe((users) => this.organizationUsers.set(users || []));
  }

  private loadMembers(): void {
    if (!this.resolvedProjectId) return;
    this.api
      .get<ProjectMemberModel[]>(`/projects/${this.resolvedProjectId}/members`)
      .subscribe((members) => this.members.set((members || []).filter((item) => item.status !== 'REMOVED')));
  }

  private readOrganizationId(): string {
    const raw = localStorage.getItem('user');
    if (!raw) return '';
    try {
      const user = JSON.parse(raw) as { organizationId?: string };
      return user.organizationId || '';
    } catch {
      return '';
    }
  }
}
