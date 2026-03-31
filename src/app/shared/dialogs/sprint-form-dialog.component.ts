import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { SprintModel } from '../models/sprint.model';

export interface SprintFormDialogData {
  sprint?: SprintModel;
  projectId?: string;
}

export interface SprintFormResult {
  name: string;
  startDate: string;
  endDate: string;
  status: string;
  projectId: string;
}

@Component({
  selector: 'app-sprint-form-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>{{ data.sprint ? 'Edit Sprint' : 'Create Sprint' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-stack">
        <mat-form-field appearance="outline">
          <mat-label>Name</mat-label>
          <input matInput formControlName="name" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Start Date</mat-label>
          <input matInput type="date" formControlName="startDate" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>End Date</mat-label>
          <input matInput type="date" formControlName="endDate" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Status</mat-label>
          <mat-select formControlName="status">
            <mat-option value="upcoming">Upcoming</mat-option>
            <mat-option value="active">Active</mat-option>
            <mat-option value="completed">Completed</mat-option>
          </mat-select>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="dialogRef.close()">Cancel</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid" (click)="submit()">
        {{ data.sprint ? 'Save' : 'Create' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form-stack { display: flex; flex-direction: column; gap: 4px; min-width: 360px; }
  `]
})
export class SprintFormDialogComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly dialogRef = inject(MatDialogRef<SprintFormDialogComponent>);
  readonly data: SprintFormDialogData = inject(MAT_DIALOG_DATA);
  form!: FormGroup;

  ngOnInit() {
    const s = this.data.sprint;
    this.form = this.fb.group({
      name: [s?.name || '', Validators.required],
      startDate: [s?.startDate ? this.toDateInput(s.startDate) : '', Validators.required],
      endDate: [s?.endDate ? this.toDateInput(s.endDate) : '', Validators.required],
      status: [s?.status || 'upcoming', Validators.required],
      projectId: [s?.projectId || this.data.projectId || '']
    });
  }

  submit() {
    if (this.form.valid) {
      this.dialogRef.close(this.form.value as SprintFormResult);
    }
  }

  private toDateInput(iso: string): string {
    return new Date(iso).toISOString().substring(0, 10);
  }
}
