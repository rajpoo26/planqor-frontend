import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { finalize } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { IssueModel } from '../models/issue.model';
import { ProjectModel } from '../models/project.model';

interface OrgMember {
  _id: string;
  name: string;
  email: string;
}

@Component({
  selector: 'app-quick-create-issue-dialog',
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
    <h2 mat-dialog-title>Create Issue</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-stack">
        <mat-form-field appearance="outline">
          <mat-label>Title</mat-label>
          <input matInput formControlName="title" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Project</mat-label>
          <mat-select formControlName="projectId">
            <mat-option *ngFor="let project of projects" [value]="project._id">
              {{ project.name }}
            </mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Priority</mat-label>
          <mat-select formControlName="priority">
            <mat-option *ngFor="let option of priorityOptions" [value]="option">
              {{ option }}
            </mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Assignee</mat-label>
          <mat-select formControlName="assignee">
            <mat-option value="">Unassigned</mat-option>
            <mat-option *ngFor="let member of assigneeOptions()" [value]="member._id">
              {{ member.name }}
            </mat-option>
          </mat-select>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="dialogRef.close()">Cancel</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid || submitting" (click)="submit()">
        {{ submitting ? 'Creating...' : 'Create' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form-stack {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 360px;
    }
  `]
})
export class QuickCreateIssueDialogComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);
  readonly dialogRef = inject(MatDialogRef<QuickCreateIssueDialogComponent>);

  readonly form = this.fb.group({
    title: ['', Validators.required],
    projectId: ['', Validators.required],
    priority: ['MEDIUM', Validators.required],
    assignee: ['']
  });

  readonly priorityOptions = ['HIGHEST', 'HIGH', 'MEDIUM', 'LOW', 'LOWEST'];
  projects: ProjectModel[] = [];
  members: OrgMember[] = [];
  submitting = false;

  ngOnInit(): void {
    this.api.get<ProjectModel[]>('/projects').subscribe((projects) => {
      this.projects = projects || [];
      if (!this.form.controls.projectId.value && this.projects.length) {
        this.form.controls.projectId.setValue(this.projects[0]._id);
      }
    });

    const storedUser = localStorage.getItem('user');
    const organizationId = storedUser ? (JSON.parse(storedUser) as { organizationId?: string }).organizationId : '';
    if (!organizationId) return;

    this.api
      .get<OrgMember[]>(`/organizations/${organizationId}/members`)
      .subscribe((members) => (this.members = members || []));
  }

  assigneeOptions(): OrgMember[] {
    const projectId = this.form.controls.projectId.value || '';
    const project = this.projects.find((item) => item._id === projectId);
    if (!project?.members?.length) return this.members;
    const memberIds = new Set(project.members);
    return this.members.filter((member) => memberIds.has(member._id));
  }

  submit(): void {
    if (this.form.invalid || this.submitting) return;
    const raw = this.form.getRawValue();
    const payload = {
      title: raw.title?.trim(),
      projectId: raw.projectId,
      priority: raw.priority,
      assignee: raw.assignee || undefined,
      type: 'TASK'
    };

    this.submitting = true;
    this.api
      .post<IssueModel>('/issues', payload)
      .pipe(finalize(() => (this.submitting = false)))
      .subscribe((created) => {
        this.dialogRef.close(created);
      });
  }
}
