import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ProjectModel } from '../models/project.model';

export interface ProjectFormDialogData {
  project?: ProjectModel;
}

export interface ProjectFormResult {
  name: string;
  description: string;
}

@Component({
  selector: 'app-project-form-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>{{ data.project ? 'Edit Project' : 'Create Project' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-stack">
        <mat-form-field appearance="outline">
          <mat-label>Name</mat-label>
          <input matInput formControlName="name" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Description</mat-label>
          <textarea matInput formControlName="description" rows="3"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="dialogRef.close()">Cancel</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid" (click)="submit()">
        {{ data.project ? 'Save' : 'Create' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form-stack { display: flex; flex-direction: column; gap: 4px; min-width: 360px; }
  `]
})
export class ProjectFormDialogComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly dialogRef = inject(MatDialogRef<ProjectFormDialogComponent>);
  readonly data: ProjectFormDialogData = inject(MAT_DIALOG_DATA);
  form!: FormGroup;

  ngOnInit() {
    this.form = this.fb.group({
      name: [this.data.project?.name || '', Validators.required],
      description: [this.data.project?.description || '']
    });
  }

  submit() {
    if (this.form.valid) {
      this.dialogRef.close(this.form.value as ProjectFormResult);
    }
  }
}
