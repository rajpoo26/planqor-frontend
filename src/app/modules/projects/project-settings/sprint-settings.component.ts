import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, OnChanges, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { ApiService } from '../../../core/services/api.service';

type DurationType = 'weekly' | 'bi-weekly' | 'monthly' | 'custom';

@Component({
  selector: 'app-sprint-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, MatButtonModule],
  template: `
    <div class="grid">
      <label>
        Sprint Prefix
        <input [(ngModel)]="sprintPrefix" maxlength="10" />
      </label>
      <label>
        Issue Prefix
        <input [(ngModel)]="issuePrefix" maxlength="10" />
      </label>
      <label>
        Sprint Duration
        <select [(ngModel)]="durationType">
          <option value="weekly">Weekly</option>
          <option value="bi-weekly">Bi-weekly</option>
          <option value="monthly">Monthly</option>
          <option value="custom">Custom</option>
        </select>
      </label>
      <label *ngIf="durationType === 'custom'">
        Custom Duration (days)
        <input type="number" [(ngModel)]="durationDays" min="1" />
      </label>
      <label class="check">
        <input type="checkbox" [(ngModel)]="autoStartNextSprint" />
        Auto start next sprint on completion
      </label>
    </div>
    <div class="actions">
      <button mat-flat-button color="primary" (click)="save()" [disabled]="saving()">Save</button>
      <span class="ok" *ngIf="saved()">Saved</span>
      <span class="err" *ngIf="error()">{{ error() }}</span>
    </div>
  `,
  styles: [`
    .grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
    label { display:flex; flex-direction:column; gap:6px; font-size:12px; color:var(--muted-color); }
    input, select { height:36px; border:1px solid var(--border-color); border-radius:6px; padding:0 10px; font-size:14px; }
    .check { grid-column: 1 / -1; display:flex; flex-direction:row; align-items:center; gap:8px; }
    .actions { margin-top:12px; display:flex; gap:10px; align-items:center; }
    .ok { color:#1f7a4f; font-size:12px; }
    .err { color:#b42318; font-size:12px; }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SprintSettingsComponent implements OnChanges {
  @Input() projectId = '';
  @Input() project: any;

  private readonly api = inject(ApiService);
  readonly saving = signal(false);
  readonly saved = signal(false);
  readonly error = signal('');

  sprintPrefix = 'SPR';
  issuePrefix = 'ISS';
  durationType: DurationType = 'bi-weekly';
  durationDays = 14;
  autoStartNextSprint = true;

  ngOnChanges(): void {
    if (!this.project) return;
    this.sprintPrefix = String(this.project.sprintPrefix || 'SPR');
    this.issuePrefix = String(this.project.issuePrefix || 'ISS');
    this.durationType = (this.project.sprintConfig?.durationType || 'bi-weekly') as DurationType;
    this.durationDays = Number(this.project.sprintConfig?.durationDays || 14);
    this.autoStartNextSprint = this.project.sprintConfig?.autoStartNextSprint ?? true;
  }

  save(): void {
    this.saved.set(false);
    this.error.set('');
    const sprintPrefix = this.sprintPrefix.trim().toUpperCase();
    const issuePrefix = this.issuePrefix.trim().toUpperCase();
    if (!sprintPrefix || !issuePrefix) {
      this.error.set('Prefixes are required');
      return;
    }
    if (this.durationType === 'custom' && (!this.durationDays || this.durationDays < 1)) {
      this.error.set('Custom duration must be greater than 0');
      return;
    }
    this.saving.set(true);
    this.api.patch(`/projects/${this.projectId}`, {
      sprintPrefix,
      issuePrefix,
      sprintConfig: {
        durationType: this.durationType,
        ...(this.durationType === 'custom' ? { durationDays: Number(this.durationDays) } : {}),
        autoStartNextSprint: this.autoStartNextSprint
      }
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.saved.set(true);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.message || 'Unable to save sprint settings');
      }
    });
  }
}

