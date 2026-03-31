import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { ProjectContextService } from '../../../core/services/project-context.service';
import { ProjectCustomFieldModel } from '../../../shared/models/project-custom-field.model';
import { ProjectLabelModel } from '../../../shared/models/project-label.model';
import { ProjectModel } from '../../../shared/models/project.model';
import { DEFAULT_ISSUE_WORKFLOW, IssueWorkflowModel, WorkflowStatus } from '../../../shared/models/workflow.model';
import { AppCardComponent } from '../../../shared/ui/components/app-card.component';
import { AppPageHeaderComponent } from '../../../shared/ui/components/app-page-header.component';
import { SprintSettingsComponent } from './sprint-settings.component';

@Component({
  selector: 'app-project-settings',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DragDropModule,
    MatTabsModule,
    MatButtonModule,
    MatIconModule,
    RouterLink,
    AppPageHeaderComponent,
    AppCardComponent,
    SprintSettingsComponent
  ],
  template: `
    <app-page-header title="Project settings" subtitle="Configure project behavior and access" />

    <mat-tab-group>
      <mat-tab label="General">
        <div class="tab-body">
          <app-card title="General settings">
            <p class="muted">Project: {{ project()?.name || '—' }}</p>
            <p class="muted">Description: {{ project()?.description || '—' }}</p>
          </app-card>
        </div>
      </mat-tab>

      <mat-tab label="Sprints">
        <div class="tab-body">
          <app-card title="Sprint Settings">
            <app-sprint-settings [projectId]="projectId()" [project]="project()" />
          </app-card>
        </div>
      </mat-tab>

      <mat-tab label="Labels">
        <div class="tab-body">
          <app-card title="Labels">
            <div class="inline-form">
              <input [(ngModel)]="newLabelName" placeholder="Label name" />
              <input [(ngModel)]="newLabelColor" placeholder="Color (hex)" />
              <button mat-flat-button color="primary" (click)="createLabel()" [disabled]="!newLabelName.trim()">
                Add
              </button>
            </div>
            <ul class="simple-list">
              <li *ngFor="let label of labels(); trackBy: trackById">
                <span class="dot" [style.background]="label.color"></span>
                <span>{{ label.name }}</span>
                <button mat-button color="warn" (click)="deleteLabel(label._id)">Delete</button>
              </li>
            </ul>
          </app-card>
        </div>
      </mat-tab>

      <mat-tab label="Workflow">
        <div class="tab-body">
          <app-card title="Workflow editor">
            <div class="workflow-grid">
              <div class="workflow-col">
                <div class="workflow-section-title">Statuses</div>

                <div class="workflow-subsection">
                  <div class="workflow-subtitle">Selected (order matters)</div>
                  <div
                    class="status-drop"
                    cdkDropList
                    (cdkDropListDropped)="reorderStates($event)"
                    [cdkDropListData]="workflow().states"
                  >
                    <div class="status-chip" *ngFor="let st of workflow().states; trackBy: trackStatus" cdkDrag>
                      <mat-icon class="drag-handle" cdkDragHandle>drag_indicator</mat-icon>
                      <span class="status-chip__label">{{ statusLabel(st) }}</span>
                      <button mat-icon-button type="button" (click)="removeState(st)" aria-label="Remove status">
                        <mat-icon>close</mat-icon>
                      </button>
                    </div>
                  </div>
                </div>

                <div class="workflow-subsection">
                  <div class="workflow-subtitle">Available</div>
                  <div class="custom-status-row">
                    <input [(ngModel)]="newWorkflowStatus" placeholder="Add custom status (e.g. QA_READY)" />
                    <button mat-flat-button color="primary" type="button" (click)="addCustomState()" [disabled]="!newWorkflowStatus.trim()">
                      Add
                    </button>
                  </div>
                  <div class="available-grid">
                    <button
                      mat-stroked-button
                      type="button"
                      *ngFor="let st of availableStatuses(); trackBy: trackStatus"
                      (click)="addState(st)"
                      [disabled]="workflow().states.includes(st)"
                    >
                      {{ statusLabel(st) }}
                    </button>
                  </div>
                </div>
              </div>

              <div class="workflow-col">
                <div class="workflow-section-title">Transitions</div>
                <div class="transition-matrix">
                  <div class="transition-row" *ngFor="let from of workflow().states; trackBy: trackStatus">
                    <div class="transition-from">{{ statusLabel(from) }}</div>
                    <div class="transition-to">
                      <label class="transition-option" *ngFor="let to of workflow().states; trackBy: trackStatus">
                        <input
                          type="checkbox"
                          [disabled]="from === to"
                          [checked]="isTransitionAllowed(from, to)"
                          (change)="toggleTransition(from, to, $event.target?.checked)"
                        />
                        <span>{{ statusLabel(to) }}</span>
                      </label>
                    </div>
                  </div>
                </div>

                <button mat-flat-button color="primary" (click)="saveWorkflow()" [disabled]="workflow().states.length < 1">
                  Save workflow
                </button>
              </div>
            </div>
          </app-card>
        </div>
      </mat-tab>

      <mat-tab label="Custom Fields">
        <div class="tab-body">
          <app-card title="Custom fields">
            <div class="inline-form wrap">
              <input [(ngModel)]="newFieldName" placeholder="Field name" />
              <select [(ngModel)]="newFieldType">
                <option value="text">text</option>
                <option value="number">number</option>
                <option value="select">select</option>
                <option value="multi-select">multi-select</option>
                <option value="date">date</option>
              </select>
              <input [(ngModel)]="newFieldOptions" placeholder="Options (comma separated)" />
              <label class="checkbox">
                <input type="checkbox" [(ngModel)]="newFieldRequired" />
                Required
              </label>
              <button mat-flat-button color="primary" (click)="createCustomField()" [disabled]="!newFieldName.trim()">
                Add
              </button>
            </div>
            <ul class="simple-list">
              <li *ngFor="let field of customFields(); trackBy: trackById">
                <span>{{ field.name }}</span>
                <small>{{ field.type }}</small>
                <button mat-button color="warn" (click)="deleteCustomField(field._id)">Delete</button>
              </li>
            </ul>
          </app-card>
        </div>
      </mat-tab>

      <mat-tab label="Permissions">
        <div class="tab-body">
          <app-card title="Permissions">
            <p class="muted">Manage project-level access in dedicated members settings.</p>
            <button mat-flat-button color="primary" [routerLink]="['/projects', projectId(), 'settings', 'members']">
              Open members
            </button>
          </app-card>
        </div>
      </mat-tab>
    </mat-tab-group>
  `,
  styles: [`
    .tab-body {
      padding: var(--space-4) 0;
    }

    .inline-form {
      display: grid;
      grid-template-columns: 1fr 1fr auto;
      gap: var(--space-2);
      margin-bottom: var(--space-3);
      align-items: center;
    }

    .inline-form.wrap {
      grid-template-columns: 1fr 140px 1fr auto auto;
    }

    .simple-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .simple-list li {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-sm);
      padding: var(--space-2);
    }

    .dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      border: 1px solid var(--border-color);
    }

    .checkbox {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: var(--font-sm);
      color: var(--muted-color);
    }

    .muted {
      color: var(--muted-color);
      font-size: var(--font-sm);
    }

    .workflow-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-4);
    }

    .workflow-col { display: flex; flex-direction: column; gap: var(--space-3); }

    .workflow-section-title {
      font-weight: 700;
      font-size: var(--font-sm);
      color: var(--text-color);
      margin-bottom: var(--space-2);
    }

    .workflow-subsection {
      border: 1px solid var(--border-color);
      border-radius: var(--radius-sm);
      padding: var(--space-3);
      background: color-mix(in srgb, var(--surface-color-elevated) 70%, transparent);
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .workflow-subtitle {
      color: var(--muted-color);
      font-weight: 600;
      font-size: var(--font-sm);
      margin-bottom: var(--space-1);
    }

    .status-drop {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      min-height: 48px;
    }

    .status-chip {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-sm);
      padding: var(--space-2);
      background: var(--surface-color);
    }

    .status-chip__label {
      flex: 1;
      font-weight: 600;
      color: var(--text-color);
    }

    .drag-handle {
      color: var(--muted-color);
      cursor: grab;
    }

    .available-grid {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .custom-status-row {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: var(--space-2);
      margin-bottom: var(--space-2);
      align-items: center;
    }

    .transition-matrix {
      border: 1px solid var(--border-color);
      border-radius: var(--radius-sm);
      padding: var(--space-3);
      background: var(--surface-color);
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .transition-row {
      display: grid;
      grid-template-columns: 140px 1fr;
      gap: var(--space-3);
      align-items: center;
      padding: var(--space-1) 0;
    }

    .transition-from {
      color: var(--muted-color);
      font-weight: 700;
      font-size: var(--font-sm);
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }

    .transition-to {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .transition-option {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: 1px solid var(--border-color);
      border-radius: 999px;
      padding: 4px 10px;
      background: color-mix(in srgb, var(--surface-color-elevated) 70%, transparent);
      cursor: pointer;
      user-select: none;
      font-size: var(--font-sm);
      color: var(--text-color);
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProjectSettingsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly projectContext = inject(ProjectContextService);

  readonly project = signal<ProjectModel | null>(null);
  readonly labels = signal<ProjectLabelModel[]>([]);
  readonly customFields = signal<ProjectCustomFieldModel[]>([]);
  readonly workflow = signal<IssueWorkflowModel>({
    states: [...DEFAULT_ISSUE_WORKFLOW.states],
    transitions: [...DEFAULT_ISSUE_WORKFLOW.transitions]
  });

  newLabelName = '';
  newLabelColor = '#5e6c84';
  newFieldName = '';
  newFieldType: ProjectCustomFieldModel['type'] = 'text';
  newFieldOptions = '';
  newFieldRequired = false;
  newWorkflowStatus = '';
  ngOnInit(): void {
    this.load();
  }

  trackById(_: number, item: { _id: string }): string {
    return item._id;
  }

  createLabel(): void {
    const projectId = this.projectId();
    this.api
      .post(`/projects/${projectId}/labels`, {
        name: this.newLabelName.trim(),
        color: this.newLabelColor || '#5e6c84'
      })
      .subscribe(() => {
        this.newLabelName = '';
        this.loadLabels();
      });
  }

  deleteLabel(labelId: string): void {
    this.api.delete(`/projects/${this.projectId()}/labels/${labelId}`).subscribe(() => this.loadLabels());
  }

  createCustomField(): void {
    const options = this.newFieldOptions
      .split(',')
      .map((option) => option.trim())
      .filter(Boolean);
    this.api
      .post(`/projects/${this.projectId()}/custom-fields`, {
        name: this.newFieldName.trim(),
        type: this.newFieldType,
        options,
        required: this.newFieldRequired
      })
      .subscribe(() => {
        this.newFieldName = '';
        this.newFieldOptions = '';
        this.newFieldRequired = false;
        this.loadCustomFields();
      });
  }

  deleteCustomField(fieldId: string): void {
    this.api
      .delete(`/projects/${this.projectId()}/custom-fields/${fieldId}`)
      .subscribe(() => this.loadCustomFields());
  }

  saveWorkflow(): void {
    const normalized = this.normalizeWorkflowForSave(this.workflow());
    this.api
      .patch(`/projects/${this.projectId()}/workflow`, {
        states: normalized.states,
        transitions: normalized.transitions
      })
      .subscribe(() => this.loadWorkflow());
  }

  private load(): void {
    this.api.get<ProjectModel>(`/projects/${this.projectId()}`).subscribe((project) => this.project.set(project));
    this.loadLabels();
    this.loadCustomFields();
    this.loadWorkflow();
  }

  private loadLabels(): void {
    this.api
      .get<ProjectLabelModel[]>(`/projects/${this.projectId()}/labels`)
      .subscribe((labels) => this.labels.set(labels || []));
  }

  private loadCustomFields(): void {
    this.api
      .get<ProjectCustomFieldModel[]>(`/projects/${this.projectId()}/custom-fields`)
      .subscribe((fields) => this.customFields.set(fields || []));
  }

  private loadWorkflow(): void {
    this.api
      .get<IssueWorkflowModel>(
        `/projects/${this.projectId()}/workflow`
      )
      .subscribe((workflow) => {
        this.workflow.set(this.normalizeWorkflowForSave(workflow || ({} as any)));
      });
  }

  projectId(): string {
    return (
      this.route.snapshot.paramMap.get('projectId') ||
      this.route.parent?.snapshot.paramMap.get('projectId') ||
      this.projectContext.currentProjectId() ||
      ''
    );
  }

  readonly allStatuses: WorkflowStatus[] = [...DEFAULT_ISSUE_WORKFLOW.states];

  trackStatus(_: number, st: WorkflowStatus): string {
    return st;
  }

  statusLabel(status: WorkflowStatus): string {
    if (status === 'TODO') return 'To Do';
    if (status === 'IN_PROGRESS') return 'In Progress';
    if (status === 'IN_REVIEW') return 'In Review';
    if (status === 'DONE') return 'Done';
    return status;
  }

  availableStatuses(): WorkflowStatus[] {
    const selected = new Set(this.workflow().states);
    return this.allStatuses.filter((st) => !selected.has(st));
  }

  addState(st: WorkflowStatus): void {
    const normalized = this.normalizeStatusKey(st);
    if (!normalized || this.workflow().states.includes(normalized)) return;
    const nextStates = [...this.workflow().states, normalized];
    this.workflow.set(this.syncTransitionsWithStates({ ...this.workflow(), states: nextStates, transitions: this.workflow().transitions }));
  }

  addCustomState(): void {
    const normalized = this.normalizeStatusKey(this.newWorkflowStatus);
    if (!normalized || this.workflow().states.includes(normalized)) return;
    this.addState(normalized);
    this.newWorkflowStatus = '';
  }

  removeState(st: WorkflowStatus): void {
    const nextStates = this.workflow().states.filter((s) => s !== st);
    const nextTransitions = (this.workflow().transitions || [])
      .filter((t) => nextStates.includes(t.from))
      .map((t) => ({ ...t, to: (t.to || []).filter((to) => nextStates.includes(to)) }));

    this.workflow.set(this.syncTransitionsWithStates({ ...this.workflow(), states: nextStates, transitions: nextTransitions }));
  }

  reorderStates(event: CdkDragDrop<WorkflowStatus[]>): void {
    const prev = [...this.workflow().states];
    moveItemInArray(prev, event.previousIndex, event.currentIndex);
    this.workflow.set(this.syncTransitionsWithStates({ ...this.workflow(), states: prev, transitions: this.workflow().transitions }));
  }

  isTransitionAllowed(from: WorkflowStatus, to: WorkflowStatus): boolean {
    return (this.workflow().transitions || []).some((t) => t.from === from && (t.to || []).includes(to));
  }

  toggleTransition(from: WorkflowStatus, to: WorkflowStatus, checked?: boolean): void {
    const nextChecked = !!checked;
    const wf = this.workflow();
    const transitions = [...(wf.transitions || [])];
    const idx = transitions.findIndex((t) => t.from === from);
    if (idx === -1) transitions.push({ from, to: [] });
    const entryIdx = idx === -1 ? transitions.length - 1 : idx;
    const entry = transitions[entryIdx];
    const currentTo = new Set(entry.to || []);
    if (nextChecked) currentTo.add(to);
    else currentTo.delete(to);
    transitions[entryIdx] = { ...entry, to: Array.from(currentTo) };
    this.workflow.set(this.syncTransitionsWithStates({ ...wf, transitions }));
  }

  private syncTransitionsWithStates(wf: IssueWorkflowModel): IssueWorkflowModel {
    const states = wf.states || [];
    const transitions = (wf.transitions || [])
      .filter((t) => states.includes(t.from))
      .map((t) => ({
        from: t.from,
        to: (t.to || []).filter((to) => states.includes(to))
      }));

    for (const from of states) {
      if (!transitions.some((t) => t.from === from)) transitions.push({ from, to: [] });
    }
    // Keep transitions deterministic: order by states order
    transitions.sort((a, b) => states.indexOf(a.from) - states.indexOf(b.from));
    return { states, transitions };
  }

  private normalizeWorkflowForSave(wf: IssueWorkflowModel): IssueWorkflowModel {
    const states = (wf?.states?.length ? wf.states : [...DEFAULT_ISSUE_WORKFLOW.states])
      .map((status) => this.normalizeStatusKey(status))
      .filter(Boolean) as WorkflowStatus[];
    const transitions = (wf?.transitions || []).map((transition) => ({
      from: this.normalizeStatusKey(transition.from),
      to: (transition.to || []).map((to) => this.normalizeStatusKey(to)).filter(Boolean)
    }));
    return this.syncTransitionsWithStates({ states, transitions });
  }

  private normalizeStatusKey(value: string): WorkflowStatus {
    return (value || '')
      .trim()
      .replace(/\s+/g, '_')
      .toUpperCase();
  }
}
