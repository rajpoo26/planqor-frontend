import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { QuillModule } from 'ngx-quill';
import { IssueModel } from '../models/issue.model';
import { ProjectCustomFieldModel } from '../models/project-custom-field.model';
import { ProjectLabelModel } from '../models/project-label.model';
import { ProjectModel } from '../models/project.model';
import { DEFAULT_ISSUE_WORKFLOW, WorkflowStatus } from '../models/workflow.model';
import { ApiService } from '../../core/services/api.service';

export interface IssueFormDialogData {
  issue?: IssueModel;
  projectId?: string;
}

export interface IssueFormResult {
  title: string;
  description: string;
  type: string;
  status: WorkflowStatus;
  priority: string;
  assignee: string;
  labels: string[];
  customFields?: Record<string, string | number | string[] | null>;
  projectId: string;
}

@Component({
  selector: 'app-issue-form-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    QuillModule
  ],
  template: `
    <h2 mat-dialog-title>{{ data.issue ? 'Edit Issue' : 'Create Issue' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-stack">
        <mat-form-field appearance="outline">
          <mat-label>Title</mat-label>
          <input matInput formControlName="title" />
        </mat-form-field>
        <div>
          <label class="editor-label">Description</label>
          <quill-editor formControlName="description" [modules]="quillModules" class="description-editor"></quill-editor>
        </div>
        <mat-form-field appearance="outline">
          <mat-label>Type</mat-label>
          <mat-select formControlName="type">
            <mat-option value="TASK">Task</mat-option>
            <mat-option value="BUG">Bug</mat-option>
            <mat-option value="STORY">Story</mat-option>
            <mat-option value="EPIC">Epic</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Status</mat-label>
          <mat-select formControlName="status">
            <mat-option *ngFor="let status of statusOptions" [value]="status">
              {{ statusLabel(status) }}
            </mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Priority</mat-label>
          <mat-select formControlName="priority">
            <mat-option value="HIGH">High</mat-option>
            <mat-option value="MEDIUM">Medium</mat-option>
            <mat-option value="LOW">Low</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Assignee</mat-label>
          <input matInput formControlName="assignee" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Labels</mat-label>
          <mat-select formControlName="labels" multiple>
            <mat-option *ngFor="let label of availableLabels" [value]="label.name">
              <span class="label-dot" [style.background]="label.color"></span>
              {{ label.name }}
            </mat-option>
          </mat-select>
        </mat-form-field>

        <ng-container *ngIf="customFields.length">
          <h4 class="section-title">Custom fields</h4>
          <div class="custom-grid">
            <ng-container *ngFor="let field of customFields; trackBy: trackCustomField">
              <mat-form-field appearance="outline" *ngIf="field.type === 'text' || field.type === 'number' || field.type === 'date'">
                <mat-label>{{ field.name }}</mat-label>
                <input
                  matInput
                  [type]="field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'"
                  [(ngModel)]="customFieldValues[field.name]"
                  [ngModelOptions]="{ standalone: true }"
                />
              </mat-form-field>
              <mat-form-field appearance="outline" *ngIf="field.type === 'select'">
                <mat-label>{{ field.name }}</mat-label>
                <mat-select
                  [(ngModel)]="customFieldValues[field.name]"
                  [ngModelOptions]="{ standalone: true }"
                >
                  <mat-option *ngFor="let option of field.options" [value]="option">{{ option }}</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline" *ngIf="field.type === 'multi-select'">
                <mat-label>{{ field.name }}</mat-label>
                <mat-select
                  multiple
                  [(ngModel)]="customFieldValues[field.name]"
                  [ngModelOptions]="{ standalone: true }"
                >
                  <mat-option *ngFor="let option of field.options" [value]="option">{{ option }}</mat-option>
                </mat-select>
              </mat-form-field>
            </ng-container>
          </div>
        </ng-container>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="dialogRef.close()">Cancel</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid" (click)="submit()">
        {{ data.issue ? 'Save' : 'Create' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form-stack { display: flex; flex-direction: column; gap: 4px; min-width: 400px; }
    .editor-label {
      display: block;
      margin: 2px 0 6px;
      font-size: 12px;
      color: var(--muted-color);
      font-weight: 600;
    }
    .description-editor {
      display: block;
      min-height: 160px;
      margin-bottom: 8px;
    }
    .section-title {
      font-size: var(--font-sm);
      margin: 4px 0 8px;
      color: var(--muted-color);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .custom-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .label-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      display: inline-block;
      margin-right: 6px;
      border: 1px solid var(--border-color);
    }
  `]
})
export class IssueFormDialogComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);
  readonly dialogRef = inject(MatDialogRef<IssueFormDialogComponent>);
  readonly data: IssueFormDialogData = inject(MAT_DIALOG_DATA);
  form!: FormGroup;
  statusOptions: WorkflowStatus[] = DEFAULT_ISSUE_WORKFLOW.states;
  availableLabels: ProjectLabelModel[] = [];
  customFields: ProjectCustomFieldModel[] = [];
  customFieldValues: Record<string, string | number | string[] | null> = {};
  readonly quillModules = {
    toolbar: [['bold', 'italic', 'link', 'code-block'], [{ list: 'ordered' }, { list: 'bullet' }]]
  };

  ngOnInit() {
    const i = this.data.issue;
    const projectId = i?.projectId || this.data.projectId || '';
    const defaultStatus = (i?.status as WorkflowStatus) || this.statusOptions[0] || 'TODO';
    this.form = this.fb.group({
      title: [i?.title || '', Validators.required],
      description: [i?.description || ''],
      type: [i?.type || 'TASK', Validators.required],
      status: [defaultStatus, Validators.required],
      priority: [i?.priority || 'MEDIUM', Validators.required],
      assignee: [i?.assignee || ''],
      labels: [i?.labels || []],
      projectId: [projectId]
    });
    this.customFieldValues = { ...(i?.customFields || {}) };
    if (projectId) {
      this.loadWorkflowStatuses(projectId);
      this.loadProjectMetadata(projectId);
    }
  }

  submit() {
    if (this.form.valid) {
      const result = this.form.value as IssueFormResult;
      this.dialogRef.close({
        ...result,
        labels: Array.isArray(result.labels) ? result.labels : [],
        customFields: this.customFieldValues
      } as IssueFormResult);
    }
  }

  statusLabel(status: WorkflowStatus): string {
    if (status === 'TODO') return 'To Do';
    if (status === 'IN_PROGRESS') return 'In Progress';
    if (status === 'IN_REVIEW') return 'In Review';
    if (status === 'DONE') return 'Done';
    return status;
  }

  private loadWorkflowStatuses(projectId: string) {
    this.api.get<ProjectModel>(`/projects/${projectId}`).subscribe({
      next: (project) => {
        const states = project.workflow?.states?.length
          ? project.workflow.states
          : DEFAULT_ISSUE_WORKFLOW.states;
        this.statusOptions = states.slice();
        const selected = this.form.get('status')?.value as WorkflowStatus;
        if (!this.statusOptions.includes(selected)) {
          this.form.get('status')?.setValue(this.statusOptions[0] || 'TODO');
        }
      },
      error: () => {
        this.statusOptions = DEFAULT_ISSUE_WORKFLOW.states.slice();
      }
    });
  }

  private loadProjectMetadata(projectId: string) {
    this.api.get<ProjectLabelModel[]>(`/projects/${projectId}/labels`).subscribe({
      next: (labels) => {
        this.availableLabels = labels || [];
      },
      error: () => {
        this.availableLabels = [];
      }
    });
    this.api.get<ProjectCustomFieldModel[]>(`/projects/${projectId}/custom-fields`).subscribe({
      next: (fields) => {
        this.customFields = fields || [];
        this.customFields.forEach((field) => {
          if (this.customFieldValues[field.name] !== undefined) return;
          this.customFieldValues[field.name] = field.type === 'multi-select' ? [] : null;
        });
      },
      error: () => {
        this.customFields = [];
      }
    });
  }

  trackCustomField(_index: number, field: ProjectCustomFieldModel): string {
    return field._id;
  }
}
