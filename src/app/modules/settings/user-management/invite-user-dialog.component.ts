import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ProjectModel } from '../../../shared/models/project.model';
import { OrganizationMemberRole } from '../../../shared/models/organization-member.model';

export interface InviteUserDialogResult {
  email: string;
  role: OrganizationMemberRole;
  projectIds: string[];
}

@Component({
  selector: 'app-invite-user-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule
  ],
  template: `
    <h2 mat-dialog-title>Invite user</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="invite-form">
        <mat-form-field appearance="outline">
          <mat-label>Email</mat-label>
          <input matInput formControlName="email" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Role</mat-label>
          <mat-select formControlName="role">
            <mat-option *ngFor="let role of roles" [value]="role">{{ role }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Projects</mat-label>
          <mat-select formControlName="projectIds" multiple>
            <mat-option *ngFor="let project of data.projects" [value]="project._id">
              {{ project.name }}
            </mat-option>
          </mat-select>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="close()">Cancel</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid" (click)="submit()">
        Invite
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .invite-form {
      min-width: 420px;
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }
  `]
})
export class InviteUserDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<InviteUserDialogComponent>);
  readonly data = inject<{ projects: ProjectModel[] }>(MAT_DIALOG_DATA);

  readonly roles: OrganizationMemberRole[] = ['ADMIN', 'MANAGER', 'MEMBER', 'DEVELOPER', 'VIEWER'];
  readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    role: ['MEMBER', Validators.required],
    projectIds: [[] as string[]]
  });

  close(): void {
    this.dialogRef.close();
  }

  submit(): void {
    if (this.form.invalid) return;
    this.dialogRef.close(this.form.value as InviteUserDialogResult);
  }
}
