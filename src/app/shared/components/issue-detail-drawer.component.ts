import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild,
  signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { QuillModule } from 'ngx-quill';
import { ApiService } from '../../core/services/api.service';
import { ActivityModel } from '../models/activity.model';
import { AttachmentModel } from '../models/attachment.model';
import { CommentModel } from '../models/comment.model';
import { IssueLinkModel, IssueLinkType } from '../models/issue-link.model';
import { IssueModel, IssueStatus } from '../models/issue.model';
import { ProjectModel } from '../models/project.model';
import { DEFAULT_ISSUE_WORKFLOW } from '../models/workflow.model';
import { AppAvatarComponent } from '../ui/components/app-avatar.component';
import { AppTagComponent } from '../ui/components/app-tag.component';
import { UserDisplayPipe } from '../pipes/user-display.pipe';

@Component({
  selector: 'app-issue-detail-drawer',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatAutocompleteModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    QuillModule,
    AppAvatarComponent,
    AppTagComponent,
    UserDisplayPipe
  ],
  template: `
    <div class="drawer" *ngIf="issue() as current">
      <header class="drawer__header">
        <h3>Issue Details</h3>
        <button mat-icon-button (click)="close.emit()">
          <mat-icon>close</mat-icon>
        </button>
      </header>

      <section class="drawer__section">
        <mat-form-field appearance="outline" class="full">
          <mat-label>Title</mat-label>
          <input
            matInput
            [(ngModel)]="draftTitle"
            (blur)="saveField('title', draftTitle)"
          />
        </mat-form-field>

        <div class="row">
          <mat-form-field appearance="outline">
            <mat-label>Status</mat-label>
            <mat-select [(ngModel)]="draftStatus" (selectionChange)="transitionStatus(draftStatus)">
              <mat-option *ngFor="let status of statusOptions()" [value]="status">
                {{ statusLabel(status) }}
              </mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Priority</mat-label>
            <mat-select [(ngModel)]="draftPriority" (selectionChange)="saveField('priority', draftPriority)">
              <mat-option value="LOW">Low</mat-option>
              <mat-option value="MEDIUM">Medium</mat-option>
              <mat-option value="HIGH">High</mat-option>
            </mat-select>
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline" class="full">
          <mat-label>Assignee</mat-label>
          <input
            matInput
            [(ngModel)]="draftAssignee"
            (blur)="saveField('assignee', draftAssignee)"
          />
        </mat-form-field>
      </section>

      <section class="drawer__section">
        <h4>Description</h4>
        <quill-editor
          [(ngModel)]="draftDescription"
          [modules]="quillModules"
          class="description-editor"
          (onBlur)="saveField('description', draftDescription)"
        ></quill-editor>
      </section>

      <section class="drawer__section">
        <h4>Labels</h4>
        <mat-form-field appearance="outline" class="full">
          <mat-label>Comma-separated labels</mat-label>
          <input matInput [(ngModel)]="labelsInput" (blur)="saveLabels()" />
        </mat-form-field>
        <div class="tags" *ngIf="current.labels?.length">
          <app-tag *ngFor="let label of current.labels" [label]="label" />
        </div>
      </section>

      <section class="drawer__section">
        <h4>Linked Issues</h4>
        <div class="row link-controls">
          <mat-form-field appearance="outline">
            <mat-label>Link type</mat-label>
            <mat-select [(ngModel)]="linkType">
              <mat-option value="blocks">blocks</mat-option>
              <mat-option value="relates_to">relates_to</mat-option>
              <mat-option value="duplicates">duplicates</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Search issue to link</mat-label>
            <input matInput [(ngModel)]="linkSearch" [matAutocomplete]="linkAuto" (input)="searchLinkTargets()" />
          </mat-form-field>
          <mat-autocomplete #linkAuto="matAutocomplete" (optionSelected)="linkIssue($event.option.value)">
            <mat-option *ngFor="let target of linkSearchResults()" [value]="target">
              {{ target.title }}
            </mat-option>
          </mat-autocomplete>
        </div>
        <ul class="list compact">
          <li *ngFor="let item of links()">
            <mat-icon>link</mat-icon>
            <span class="link-type">{{ relationLabel(item) }}</span>
            <strong>{{ item.issue.title }}</strong>
            <small>({{ item.issue.status }})</small>
          </li>
        </ul>
      </section>

      <section class="drawer__section">
        <h4>Comments</h4>
        <div class="comment-form">
          <mat-form-field appearance="outline" class="full">
            <mat-label>Add comment</mat-label>
            <textarea
              #commentInput
              matInput
              rows="2"
              [(ngModel)]="newComment"
              [matAutocomplete]="mentionAuto"
              (input)="onCommentInput()"
              (click)="onCommentInput()"
              (keyup)="onCommentInput()"
            ></textarea>
          </mat-form-field>
          <mat-autocomplete #mentionAuto="matAutocomplete" (optionSelected)="insertMention($event.option.value)">
            <mat-option *ngFor="let option of mentionSuggestions()" [value]="option">
              <span class="mention-option">{{ '@' + option.username }}</span>
              <small class="mention-option__meta">{{ option.name }}</small>
            </mat-option>
          </mat-autocomplete>
          <button mat-flat-button color="primary" (click)="addComment()" [disabled]="!newComment.trim()">
            Add
          </button>
        </div>
        <ul class="list">
          <li *ngFor="let comment of comments()">
            <app-avatar [name]="comment.author | userDisplay" [size]="22" />
            <div>
              <strong>{{ comment.author | userDisplay }}</strong>
              <p [innerHTML]="highlightMentions(comment.message)"></p>
              <small>{{ comment.createdAt | date: 'short' }}</small>
            </div>
          </li>
        </ul>
      </section>

      <section class="drawer__section">
        <h4>Attachments</h4>
        <ul class="list compact">
          <li *ngFor="let attachment of attachments()">
            <mat-icon>attach_file</mat-icon>
            <a [href]="attachment.fileUrl" target="_blank">{{ attachment.fileName }}</a>
          </li>
        </ul>
      </section>

      <section class="drawer__section">
        <h4>Activity</h4>
        <div class="activity-filters" *ngIf="activities().length">
          <mat-form-field appearance="outline">
            <mat-label>Event</mat-label>
            <mat-select [(ngModel)]="activityActionFilter">
              <mat-option value="">All</mat-option>
              <mat-option *ngFor="let action of activityActions()" [value]="action">
                {{ actionLabel(action) }}
              </mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Actor</mat-label>
            <mat-select [(ngModel)]="activityActorFilter">
              <mat-option value="">All</mat-option>
              <mat-option *ngFor="let actor of activityActors()" [value]="actor">
                {{ actor | userDisplay }}
              </mat-option>
            </mat-select>
          </mat-form-field>
        </div>
        <div class="activity-group" *ngFor="let group of groupedActivities()">
          <h5>{{ group.label }}</h5>
          <ul class="timeline">
            <li *ngFor="let item of group.items">
              <app-avatar [name]="item.performedBy | userDisplay" [size]="22" />
              <div class="timeline__content">
                <p>{{ formatActivityMessage(item) }}</p>
                <small>{{ item.createdAt | date: 'shortTime' }}</small>
              </div>
            </li>
          </ul>
        </div>
      </section>
    </div>
  `,
  styles: [
    `
      .drawer {
        width: min(560px, 92vw);
        height: 100%;
        overflow: auto;
        padding: var(--space-4);
        background: var(--surface-color);
      }

      .drawer__header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: var(--space-3);
      }

      .drawer__section {
        border-top: 1px solid var(--border-color);
        padding-top: var(--space-3);
        margin-top: var(--space-3);
      }

      .drawer__section h4 {
        font-size: var(--font-sm);
        margin-bottom: var(--space-2);
      }

      .row {
        display: grid;
        gap: var(--space-2);
        grid-template-columns: 1fr 1fr;
      }

      .full {
        width: 100%;
      }

      .description-editor {
        display: block;
        min-height: 180px;
      }

      .tags {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
      }

      .comment-form {
        margin-bottom: var(--space-2);
      }

      .link-controls {
        margin-bottom: var(--space-2);
      }

      .link-type {
        color: var(--muted-color);
        text-transform: lowercase;
      }

      .list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: var(--space-2);
      }

      .list li {
        display: flex;
        gap: var(--space-2);
        align-items: flex-start;
        font-size: var(--font-sm);
      }

      .list.compact li {
        align-items: center;
      }

      .list p {
        margin: 2px 0;
        white-space: pre-wrap;
      }

      .list small {
        color: var(--muted-color);
      }

      .timeline {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: var(--space-2);
      }

      .activity-filters {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--space-2);
        margin-bottom: var(--space-2);
      }

      .activity-group {
        margin-bottom: var(--space-3);
      }

      .activity-group h5 {
        margin: 0 0 var(--space-1);
        font-size: var(--font-xs);
        color: var(--muted-color);
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      .timeline li {
        display: flex;
        gap: var(--space-2);
        align-items: flex-start;
        padding: var(--space-1) 0;
      }

      .timeline__content {
        flex: 1;
      }

      .timeline__content p {
        margin: 0 0 2px;
        font-size: var(--font-sm);
        line-height: 1.4;
      }

      .mention-option {
        font-weight: 600;
      }

      .mention-option__meta {
        margin-left: 8px;
        color: var(--muted-color);
      }

      .drawer ::ng-deep .mention {
        color: var(--brand-color);
        background: color-mix(in srgb, var(--brand-color) 14%, transparent);
        border-radius: 4px;
        padding: 1px 4px;
        font-weight: 600;
      }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class IssueDetailDrawerComponent implements OnChanges {
  @ViewChild('commentInput') private commentInput?: ElementRef<HTMLTextAreaElement>;
  @Input() issueId: string | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() issueUpdated = new EventEmitter<IssueModel>();

  readonly issue = signal<IssueModel | null>(null);
  readonly comments = signal<CommentModel[]>([]);
  readonly attachments = signal<AttachmentModel[]>([]);
  readonly activities = signal<ActivityModel[]>([]);
  readonly links = signal<IssueLinkModel[]>([]);
  readonly mentionSuggestions = signal<MentionOption[]>([]);
  readonly linkSearchResults = signal<IssueModel[]>([]);
  readonly allowedTransitions = signal<IssueStatus[]>([]);

  draftTitle = '';
  draftStatus: IssueStatus = 'TODO';
  draftPriority = 'MEDIUM';
  draftAssignee = '';
  draftDescription = '';
  labelsInput = '';
  newComment = '';
  linkType: IssueLinkType = 'relates_to';
  linkSearch = '';
  activityActionFilter = '';
  activityActorFilter = '';
  readonly quillModules = {
    toolbar: [['bold', 'italic', 'link', 'code-block'], [{ list: 'ordered' }, { list: 'bullet' }]]
  };
  private mentionStartIndex: number | null = null;
  private mentionEndIndex: number | null = null;
  private hasLoadedMentionUsers = false;
  private mentionOptions: MentionOption[] = [];

  constructor(private readonly api: ApiService) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['issueId']?.currentValue) {
      this.load(changes['issueId'].currentValue as string);
    }
  }

  addComment() {
    const id = this.issueId;
    if (!id || !this.newComment.trim()) return;
    this.api.post<CommentModel>('/comments', { issueId: id, message: this.newComment.trim() }).subscribe(() => {
      this.newComment = '';
      this.mentionSuggestions.set([]);
      this.api.get<CommentModel[]>(`/comments/issue/${id}`).subscribe((list) => this.comments.set(list || []));
    });
  }

  searchLinkTargets() {
    const id = this.issueId;
    const text = this.linkSearch.trim();
    if (!id || text.length < 2) {
      this.linkSearchResults.set([]);
      return;
    }

    this.api.get<IssueModel[]>('/issues/search', { text }).subscribe((issues) => {
      const existingLinkedIds = new Set(this.links().map((item) => item.issue._id));
      const filtered = (issues || []).filter(
        (issue) => issue._id !== id && !existingLinkedIds.has(issue._id)
      );
      this.linkSearchResults.set(filtered.slice(0, 10));
    });
  }

  linkIssue(target: IssueModel) {
    const id = this.issueId;
    if (!id) return;
    this.api
      .post(`/issues/${id}/link`, { targetIssueId: target._id, type: this.linkType })
      .subscribe(() => {
        this.linkSearch = '';
        this.linkSearchResults.set([]);
        this.loadLinks(id);
      });
  }

  transitionStatus(status: IssueStatus) {
    const id = this.issueId;
    const current = this.issue();
    if (!id || !current || status === current.status) return;

    this.api.patch<IssueModel>(`/issues/${id}/transition`, { toStatus: status }).subscribe({
      next: (updated) => {
        this.applyIssue(updated);
        this.issueUpdated.emit(updated);
        this.api.get<ActivityModel[]>(`/activities/entity/${id}`).subscribe((list) => {
          this.activities.set(list || []);
        });
      },
      error: () => {
        this.draftStatus = current.status;
      }
    });
  }

  relationLabel(link: IssueLinkModel): string {
    if (link.direction === 'outward') return link.type;
    if (link.type === 'blocks') return 'is blocked by';
    return link.type;
  }

  saveLabels() {
    const labels = this.labelsInput
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
    this.saveField('labels', labels);
  }

  saveField(
    key: 'title' | 'priority' | 'assignee' | 'description' | 'labels',
    value: string | string[]
  ) {
    const current = this.issue();
    if (!current || !this.issueId) return;
    const existing = current[key];
    const isEqual = Array.isArray(existing)
      ? JSON.stringify(existing) === JSON.stringify(value)
      : existing === value;
    if (isEqual) return;

    this.api.patch<IssueModel>(`/issues/${this.issueId}`, { [key]: value }).subscribe((updated) => {
      this.applyIssue(updated);
      this.issueUpdated.emit(updated);
      this.api.get<ActivityModel[]>(`/activities/entity/${this.issueId}`).subscribe((list) => {
        this.activities.set(list || []);
      });
    });
  }

  private load(id: string) {
    this.loadMentionUsers();
    this.api.get<IssueModel>(`/issues/${id}`).subscribe((issue) => {
      this.applyIssue(issue);
    });
    this.api.get<CommentModel[]>(`/comments/issue/${id}`).subscribe((list) => this.comments.set(list || []));
    this.api
      .get<AttachmentModel[]>(`/attachments/issue/${id}`)
      .subscribe((list) => this.attachments.set(list || []));
    this.api.get<ActivityModel[]>(`/activities/entity/${id}`).subscribe((list) => this.activities.set(list || []));
    this.loadLinks(id);
  }

  private loadLinks(id: string) {
    this.api.get<IssueLinkModel[]>(`/issues/${id}/links`).subscribe((links) => this.links.set(links || []));
  }

  private applyIssue(issue: IssueModel) {
    this.issue.set(issue);
    this.draftTitle = issue.title || '';
    this.draftStatus = issue.status || 'TODO';
    this.draftPriority = issue.priority || 'MEDIUM';
    this.draftAssignee = issue.assignee || '';
    this.draftDescription = issue.description || '';
    this.labelsInput = (issue.labels || []).join(', ');
    this.loadWorkflow(issue.projectId, this.draftStatus);
  }

  statusOptions(): IssueStatus[] {
    const current = this.issue()?.status;
    if (!current) return [];
    const options = new Set<IssueStatus>([current, ...this.allowedTransitions()]);
    return Array.from(options);
  }

  statusLabel(status: IssueStatus): string {
    if (status === 'TODO') return 'To Do';
    if (status === 'IN_PROGRESS') return 'In Progress';
    if (status === 'IN_REVIEW') return 'In Review';
    if (status === 'DONE') return 'Done';
    return status;
  }

  onCommentInput() {
    const input = this.commentInput?.nativeElement;
    if (!input) return;

    const cursor = input.selectionStart ?? this.newComment.length;
    const beforeCursor = this.newComment.slice(0, cursor);
    const mentionMatch = beforeCursor.match(/(^|\s)@([a-zA-Z0-9._-]*)$/);
    if (!mentionMatch) {
      this.mentionStartIndex = null;
      this.mentionEndIndex = null;
      this.mentionSuggestions.set([]);
      return;
    }

    const query = mentionMatch[2].toLowerCase();
    const atIndex = beforeCursor.lastIndexOf('@');
    this.mentionStartIndex = atIndex;
    this.mentionEndIndex = cursor;

    const filtered = this.mentionOptions.filter((option) =>
      option.username.toLowerCase().includes(query) || option.name.toLowerCase().includes(query)
    );
    this.mentionSuggestions.set(filtered.slice(0, 8));
  }

  insertMention(option: MentionOption) {
    if (this.mentionStartIndex === null || this.mentionEndIndex === null) return;
    const before = this.newComment.slice(0, this.mentionStartIndex);
    const after = this.newComment.slice(this.mentionEndIndex);
    const mentionToken = `@${option.username} `;
    this.newComment = `${before}${mentionToken}${after}`;
    this.mentionSuggestions.set([]);

    const targetPos = before.length + mentionToken.length;
    queueMicrotask(() => {
      const input = this.commentInput?.nativeElement;
      if (!input) return;
      input.focus();
      input.setSelectionRange(targetPos, targetPos);
    });
  }

  highlightMentions(message: string): string {
    const escaped = this.escapeHtml(message);
    return escaped.replace(/(^|\s)(@[a-zA-Z0-9._-]+)/g, '$1<span class="mention">$2</span>');
  }

  activityActions(): string[] {
    return Array.from(new Set(this.activities().map((item) => item.action))).sort();
  }

  activityActors(): string[] {
    return Array.from(new Set(this.activities().map((item) => item.performedBy))).sort();
  }

  actionLabel(action: string): string {
    const labels: Record<string, string> = {
      issue_created: 'Issue created',
      issue_updated: 'Issue updated',
      issue_status_changed: 'Status changed',
      issue_assigned: 'Assignee changed',
      issue_reordered: 'Issue reordered',
      issue_linked: 'Issue linked',
      comment_added: 'Comment added'
    };
    return labels[action] || action.replace(/_/g, ' ');
  }

  groupedActivities(): Array<{ label: string; items: ActivityModel[] }> {
    const filtered = this.activities().filter((item) => {
      const actionOk = !this.activityActionFilter || item.action === this.activityActionFilter;
      const actorOk = !this.activityActorFilter || item.performedBy === this.activityActorFilter;
      return actionOk && actorOk;
    });

    const map = new Map<string, ActivityModel[]>();
    filtered.forEach((item) => {
      const date = new Date(item.createdAt);
      const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(item);
    });

    return Array.from(map.entries())
      .sort((a, b) => new Date(b[1][0].createdAt).getTime() - new Date(a[1][0].createdAt).getTime())
      .map(([, items]) => ({
        label: this.dayLabel(items[0].createdAt),
        items: items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      }));
  }

  formatActivityMessage(item: ActivityModel): string {
    const actor = this.userLabel(item.performedBy);
    if (item.action === 'issue_status_changed') {
      const from = String(item.metadata?.['from'] || '');
      const to = String(item.metadata?.['to'] || item.metadata?.['status'] || '');
      if (from && to) return `${actor} changed status from ${from} to ${to}.`;
      if (to) return `${actor} changed status to ${to}.`;
      return `${actor} changed issue status.`;
    }
    if (item.action === 'issue_assigned') {
      const assignee = String(item.metadata?.['assignee'] || '');
      return assignee ? `${actor} assigned issue to ${this.userLabel(assignee)}.` : `${actor} updated assignee.`;
    }
    if (item.action === 'issue_updated') {
      const fields = Array.isArray(item.metadata?.['fields']) ? (item.metadata?.['fields'] as string[]) : [];
      if (fields.length) return `${actor} updated ${fields.join(', ')}.`;
      return `${actor} updated this issue.`;
    }
    return `${actor} ${this.actionLabel(item.action).toLowerCase()}.`;
  }

  private loadMentionUsers() {
    if (this.hasLoadedMentionUsers) return;
    this.hasLoadedMentionUsers = true;

    const storedUser = localStorage.getItem('user');
    const organizationId = storedUser ? (JSON.parse(storedUser) as { organizationId?: string }).organizationId : '';
    if (!organizationId) return;

    this.api
      .get<Array<{ _id: string; name: string; email: string }>>(`/organizations/${organizationId}/members`)
      .subscribe((members) => {
        const options = (members || []).map((member) => ({
          id: member._id,
          name: member.name,
          username: this.toUsername(member.name, member.email)
        }));
        const deduped = new Map<string, MentionOption>();
        options.forEach((option) => {
          if (!deduped.has(option.username)) deduped.set(option.username, option);
        });
        this.mentionOptions = Array.from(deduped.values()).sort((a, b) =>
          a.username.localeCompare(b.username)
        );
      });
  }

  private toUsername(name: string, email: string): string {
    const first = this.normalizeHandle(name.split(/\s+/)[0] || '');
    if (first) return first;
    const emailUser = this.normalizeHandle(email.split('@')[0] || '');
    if (emailUser) return emailUser;
    return this.normalizeHandle(name) || 'user';
  }

  private normalizeHandle(value: string): string {
    return value.toLowerCase().replace(/[^a-z0-9._-]/g, '');
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  private loadWorkflow(projectId: string, currentStatus: IssueStatus) {
    this.api.get<ProjectModel>(`/projects/${projectId}`).subscribe({
      next: (project) => {
        const workflow = project.workflow || DEFAULT_ISSUE_WORKFLOW;
        const transition = workflow.transitions.find((item) => item.from === currentStatus);
        this.allowedTransitions.set((transition?.to || []).slice());
      },
      error: () => {
        const fallback = DEFAULT_ISSUE_WORKFLOW.transitions.find((item) => item.from === currentStatus);
        this.allowedTransitions.set((fallback?.to || []).slice());
      }
    });
  }

  private dayLabel(iso: string): string {
    const target = new Date(iso);
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
    const diffDays = Math.round((startOfToday - startOfTarget) / 86400000);
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    return target.toLocaleDateString();
  }

  private userLabel(userId: string): string {
    const match = this.mentionOptions.find((option) => option.id === userId);
    return match?.name || userId;
  }
}

interface MentionOption {
  id: string;
  name: string;
  username: string;
}
