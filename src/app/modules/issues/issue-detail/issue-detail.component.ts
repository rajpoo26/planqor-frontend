import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { distinctUntilChanged, filter, forkJoin, map } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import {
  IssueFormDialogComponent,
  IssueFormDialogData,
  IssueFormResult
} from '../../../shared/dialogs/issue-form-dialog.component';
import { ActivityModel } from '../../../shared/models/activity.model';
import { AttachmentModel } from '../../../shared/models/attachment.model';
import { CommentModel } from '../../../shared/models/comment.model';
import { IssueModel } from '../../../shared/models/issue.model';
import { AppAvatarComponent } from '../../../shared/ui/components/app-avatar.component';
import { AppBadgeComponent } from '../../../shared/ui/components/app-badge.component';
import { AppPageHeaderComponent } from '../../../shared/ui/components/app-page-header.component';
import { AppTagComponent } from '../../../shared/ui/components/app-tag.component';
import { UserDisplayPipe } from '../../../shared/pipes/user-display.pipe';

@Component({
  selector: 'app-issue-detail',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    TranslateModule,
    MatButtonModule,
    MatAutocompleteModule,
    MatIconModule,
    MatDialogModule,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    AppPageHeaderComponent,
    AppAvatarComponent,
    AppBadgeComponent,
    AppTagComponent,
    UserDisplayPipe
  ],
  template: `
    <ng-container *ngIf="issue() as iss">
      <app-page-header [title]="iss.title">
        <button mat-stroked-button (click)="goBack()">
          <mat-icon>arrow_back</mat-icon> {{ 'ISSUES.DETAIL.BACK' | translate }}
        </button>
        <button mat-flat-button color="primary" (click)="openEdit()">
          <mat-icon>edit</mat-icon> {{ 'ISSUES.DETAIL.EDIT' | translate }}
        </button>
      </app-page-header>

      <div class="detail-grid">
        <!-- Main content -->
        <main class="main-content">
          <!-- Description -->
          <section class="content-section">
            <h3 class="section-title">{{ 'ISSUES.DETAIL.DESCRIPTION' | translate }}</h3>
            <div class="description-body" *ngIf="iss.description; else noDesc">
              <div [innerHTML]="iss.description"></div>
            </div>
            <ng-template #noDesc>
              <p class="empty-text">{{ 'ISSUES.DETAIL.NO_DESCRIPTION' | translate }}</p>
            </ng-template>
          </section>

          <!-- Tabs: Comments / Attachments / Activity -->
          <mat-tab-group class="detail-tabs">
            <mat-tab>
              <ng-template mat-tab-label>
                <mat-icon>chat_bubble_outline</mat-icon>
                {{ 'ISSUES.DETAIL.TAB_COMMENTS' | translate }} ({{ comments().length }})
              </ng-template>
              <div class="tab-body">
                <!-- Add comment -->
                <div class="comment-form">
                  <mat-form-field appearance="outline" class="comment-input">
                    <mat-label>{{ 'ISSUES.DETAIL.ADD_COMMENT' | translate }}</mat-label>
                    <textarea
                      #detailCommentInput
                      matInput
                      [formControl]="commentCtrl"
                      rows="2"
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
                  <button mat-flat-button color="primary" [disabled]="commentCtrl.invalid" (click)="postComment()">
                    {{ 'ISSUES.DETAIL.SEND' | translate }}
                  </button>
                </div>

                <!-- Comment list -->
                <ul class="comment-list" *ngIf="comments().length; else noComments">
                  <li *ngFor="let c of comments()" class="comment-item">
                    <app-avatar [name]="c.author | userDisplay" [size]="28" />
                    <div class="comment-body">
                      <div class="comment-header">
                        <strong>{{ c.author | userDisplay }}</strong>
                        <time>{{ c.createdAt | date:'short' }}</time>
                      </div>
                      <p class="comment-message" [innerHTML]="highlightMentions(c.message)"></p>
                    </div>
                  </li>
                </ul>
                <ng-template #noComments>
                  <div class="empty-tab">
                    <mat-icon>chat_bubble_outline</mat-icon>
                    <p>{{ 'ISSUES.DETAIL.NO_COMMENTS' | translate }}</p>
                  </div>
                </ng-template>
              </div>
            </mat-tab>

            <mat-tab>
              <ng-template mat-tab-label>
                <mat-icon>attach_file</mat-icon>
                {{ 'ISSUES.DETAIL.TAB_ATTACHMENTS' | translate }} ({{ attachments().length }})
              </ng-template>
              <div class="tab-body">
                <ul class="attachment-list" *ngIf="attachments().length; else noAttachments">
                  <li *ngFor="let a of attachments()" class="attachment-item">
                    <mat-icon>insert_drive_file</mat-icon>
                    <div class="attachment-body">
                      <a [href]="a.fileUrl" target="_blank" class="attachment-name">{{ a.fileName }}</a>
                      <span class="attachment-meta">{{ a.uploadedBy | userDisplay }} &middot; {{ a.createdAt | date:'short' }}</span>
                    </div>
                  </li>
                </ul>
                <ng-template #noAttachments>
                  <div class="empty-tab">
                    <mat-icon>attach_file</mat-icon>
                    <p>{{ 'ISSUES.DETAIL.NO_ATTACHMENTS' | translate }}</p>
                  </div>
                </ng-template>
              </div>
            </mat-tab>

            <mat-tab>
              <ng-template mat-tab-label>
                <mat-icon>history</mat-icon>
                {{ 'ISSUES.DETAIL.TAB_ACTIVITY' | translate }}
              </ng-template>
              <div class="tab-body">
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
                  <ul class="activity-list">
                    <li *ngFor="let a of group.items" class="activity-item">
                      <app-avatar [name]="a.performedBy | userDisplay" [size]="22" />
                      <div class="activity-body">
                        <span class="activity-action">{{ formatActivityMessage(a) }}</span>
                      </div>
                      <time class="activity-time">{{ a.createdAt | date:'shortTime' }}</time>
                    </li>
                  </ul>
                </div>
                <ng-template #noActivity>
                  <div class="empty-tab">
                    <mat-icon>history</mat-icon>
                    <p>{{ 'ISSUES.DETAIL.NO_ACTIVITY' | translate }}</p>
                  </div>
                </ng-template>
              </div>
            </mat-tab>
          </mat-tab-group>
        </main>

        <!-- Metadata sidebar -->
        <aside class="meta-panel">
          <section class="meta-section">
            <h4>{{ 'ISSUES.DETAIL.DETAILS' | translate }}</h4>
            <dl class="meta-list">
              <div class="meta-row">
                <dt>{{ 'ISSUES.TABLE.STATUS' | translate }}</dt>
                <dd><app-badge [label]="iss.status" [color]="statusColor(iss.status)" /></dd>
              </div>
              <div class="meta-row">
                <dt>{{ 'ISSUES.TABLE.PRIORITY' | translate }}</dt>
                <dd class="priority-cell">
                  <mat-icon class="priority-icon" [class]="'priority--' + iss.priority">{{ priorityIcon(iss.priority) }}</mat-icon>
                  {{ iss.priority }}
                </dd>
              </div>
              <div class="meta-row" *ngIf="iss.type">
                <dt>{{ 'ISSUES.DETAIL.TYPE' | translate }}</dt>
                <dd>
                  <mat-icon class="type-icon">{{ typeIcon(iss.type) }}</mat-icon>
                  {{ iss.type }}
                </dd>
              </div>
              <div class="meta-row">
                <dt>{{ 'ISSUES.TABLE.ASSIGNEE' | translate }}</dt>
                <dd *ngIf="iss.assignee" class="assignee-cell">
                  <app-avatar [name]="iss.assignee | userDisplay" [size]="20" />
                  {{ iss.assignee | userDisplay }}
                </dd>
                <dd *ngIf="!iss.assignee" class="muted">{{ 'ISSUES.DETAIL.UNASSIGNED' | translate }}</dd>
              </div>
              <div class="meta-row" *ngIf="iss.reporter">
                <dt>{{ 'ISSUES.DETAIL.REPORTER' | translate }}</dt>
                <dd class="assignee-cell">
                  <app-avatar [name]="iss.reporter | userDisplay" [size]="20" />
                  {{ iss.reporter | userDisplay }}
                </dd>
              </div>
              <div class="meta-row">
                <dt>{{ 'ISSUES.DETAIL.CREATED_AT' | translate }}</dt>
                <dd>{{ iss.createdAt | date:'mediumDate' }}</dd>
              </div>
              <div class="meta-row">
                <dt>{{ 'ISSUES.TABLE.UPDATED_AT' | translate }}</dt>
                <dd>{{ iss.updatedAt | date:'mediumDate' }}</dd>
              </div>
            </dl>
          </section>

          <section class="meta-section" *ngIf="iss.labels?.length">
            <h4>{{ 'ISSUES.DETAIL.LABELS' | translate }}</h4>
            <div class="label-list">
              <app-tag *ngFor="let l of iss.labels" [label]="l" />
            </div>
          </section>

          <section class="meta-section">
            <h4>Sprint Journey</h4>
            <p class="muted">Carried forward {{ iss.carryForwardCount || 0 }} times</p>
            <p class="muted" *ngIf="sprintJourney(iss)">{{ sprintJourney(iss) }}</p>
          </section>
        </aside>
      </div>
    </ng-container>
  `,
  styles: [`
    .detail-grid {
      display: grid;
      grid-template-columns: 1fr 280px;
      gap: var(--space-5);
    }

    @media (max-width: 768px) {
      .detail-grid {
        grid-template-columns: 1fr;
      }
      .meta-panel { order: -1; }
    }

    .main-content { min-width: 0; }

    .content-section {
      background: var(--surface-color);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      padding: var(--space-4);
      margin-bottom: var(--space-4);
    }

    .section-title {
      font-size: var(--font-sm);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted-color);
      margin-bottom: var(--space-3);
    }

    .description-body {
      font-size: var(--font-sm);
      line-height: 1.7;
    }

    .description-body :is(p, ul, ol) {
      margin: 0 0 var(--space-2);
    }

    .empty-text {
      font-size: var(--font-sm);
      color: var(--muted-color);
      font-style: italic;
    }

    .detail-tabs ::ng-deep .mat-mdc-tab .mdc-tab__content {
      gap: 6px;
    }

    .detail-tabs ::ng-deep .mat-mdc-tab .mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }

    .tab-body {
      padding: var(--space-4) 0;
    }

    /* Comments */
    .comment-form {
      display: flex;
      gap: var(--space-2);
      align-items: flex-start;
      margin-bottom: var(--space-4);
    }

    .comment-input { flex: 1; }

    .comment-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .comment-item {
      display: flex;
      gap: var(--space-3);
      align-items: flex-start;
    }

    .comment-body { flex: 1; }

    .comment-header {
      display: flex;
      align-items: baseline;
      gap: var(--space-2);
      margin-bottom: 2px;
    }

    .comment-header strong { font-size: var(--font-sm); }

    .comment-header time {
      font-size: var(--font-xs);
      color: var(--muted-color);
    }

    .comment-message {
      font-size: var(--font-sm);
      line-height: 1.5;
      margin: 0;
      white-space: pre-wrap;
    }

    .mention-option {
      font-weight: 600;
    }

    .mention-option__meta {
      margin-left: 8px;
      color: var(--muted-color);
    }

    :host ::ng-deep .mention {
      color: var(--brand-color);
      background: color-mix(in srgb, var(--brand-color) 14%, transparent);
      border-radius: 4px;
      padding: 1px 4px;
      font-weight: 600;
    }

    /* Attachments */
    .attachment-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .attachment-item {
      display: flex;
      gap: var(--space-2);
      align-items: center;
      padding: var(--space-2) var(--space-3);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-sm);
    }

    .attachment-item mat-icon {
      color: var(--muted-color);
    }

    .attachment-body { flex: 1; display: flex; flex-direction: column; }

    .attachment-name {
      font-size: var(--font-sm);
      font-weight: 500;
      color: var(--brand-color);
      text-decoration: none;
    }

    .attachment-name:hover { text-decoration: underline; }

    .attachment-meta {
      font-size: var(--font-xs);
      color: var(--muted-color);
    }

    /* Activity timeline */
    .activity-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .activity-item {
      display: flex;
      align-items: flex-start;
      gap: var(--space-3);
      padding: var(--space-1) 0;
    }

    .activity-body {
      flex: 1;
      font-size: var(--font-sm);
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }

    .activity-action { color: var(--muted-color); }
    .activity-field { font-weight: 500; }

    .activity-time {
      font-size: var(--font-xs);
      color: var(--muted-color);
      white-space: nowrap;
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

    .empty-tab {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-8) 0;
      color: var(--muted-color);
    }

    .empty-tab mat-icon { font-size: 48px; width: 48px; height: 48px; opacity: 0.4; }
    .empty-tab p { font-size: var(--font-sm); }

    /* Metadata panel */
    .meta-panel {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .meta-section {
      background: var(--surface-color);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      padding: var(--space-4);
    }

    .meta-section h4 {
      font-size: var(--font-sm);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted-color);
      margin-bottom: var(--space-3);
    }

    .meta-list { margin: 0; }

    .meta-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: var(--space-2) 0;
      border-bottom: 1px solid var(--border-color);
    }

    .meta-row:last-child { border-bottom: none; }

    .meta-row dt {
      font-size: var(--font-sm);
      color: var(--muted-color);
    }

    .meta-row dd {
      display: flex;
      align-items: center;
      gap: var(--space-1);
      font-size: var(--font-sm);
      font-weight: 500;
    }

    .priority-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
    }

    .priority--HIGH, .priority--HIGHEST { color: #bf2600; }
    .priority--MEDIUM { color: #974f0c; }
    .priority--LOW, .priority--LOWEST { color: #006644; }

    .type-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
      color: var(--muted-color);
    }

    .priority-cell, .assignee-cell {
      display: inline-flex;
      align-items: center;
      gap: var(--space-1);
    }

    .muted { color: var(--muted-color); font-style: italic; }

    .label-list {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-1);
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class IssueDetailComponent implements OnInit {
  @ViewChild('detailCommentInput') private detailCommentInput?: ElementRef<HTMLTextAreaElement>;
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  readonly issue = signal<IssueModel | null>(null);
  readonly comments = signal<CommentModel[]>([]);
  readonly attachments = signal<AttachmentModel[]>([]);
  readonly activities = signal<ActivityModel[]>([]);
  readonly mentionSuggestions = signal<MentionOption[]>([]);
  readonly commentCtrl = new FormControl('', { nonNullable: true, validators: [Validators.required] });
  activityActionFilter = '';
  activityActorFilter = '';
  private mentionStartIndex: number | null = null;
  private mentionEndIndex: number | null = null;
  private mentionOptions: MentionOption[] = [];

  ngOnInit(): void {
    this.loadMentionUsers();
    this.route.paramMap
      .pipe(
        map((params) => params.get('id') || ''),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((id) => {
        if (!id) return;
        this.load(id);
      });
  }

  goBack() {
    this.router.navigate(['/issues']);
  }

  openEdit() {
    const iss = this.issue();
    if (!iss) return;
    const ref = this.dialog.open(IssueFormDialogComponent, {
      data: { issue: iss } as IssueFormDialogData,
      width: '560px'
    });
    ref.afterClosed().pipe(filter(Boolean)).subscribe((result: IssueFormResult) => {
      const { projectId, ...payload } = result;
      this.api.patch(`/issues/${iss._id}`, payload).subscribe(() => this.load(iss._id));
    });
  }

  postComment() {
    const iss = this.issue();
    if (!iss || this.commentCtrl.invalid) return;
    this.api.post('/comments', { issueId: iss._id, message: this.commentCtrl.value }).subscribe(() => {
      this.commentCtrl.reset();
      this.mentionSuggestions.set([]);
      this.loadComments(iss._id);
    });
  }

  onCommentInput() {
    const input = this.detailCommentInput?.nativeElement;
    const value = this.commentCtrl.value || '';
    if (!input) return;

    const cursor = input.selectionStart ?? value.length;
    const beforeCursor = value.slice(0, cursor);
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
    const value = this.commentCtrl.value || '';
    if (this.mentionStartIndex === null || this.mentionEndIndex === null) return;

    const before = value.slice(0, this.mentionStartIndex);
    const after = value.slice(this.mentionEndIndex);
    const mentionToken = `@${option.username} `;
    const merged = `${before}${mentionToken}${after}`;
    this.commentCtrl.setValue(merged);
    this.mentionSuggestions.set([]);

    const targetPos = before.length + mentionToken.length;
    queueMicrotask(() => {
      const input = this.detailCommentInput?.nativeElement;
      if (!input) return;
      input.focus();
      input.setSelectionRange(targetPos, targetPos);
    });
  }

  highlightMentions(message: string): string {
    const escaped = this.escapeHtml(message);
    return escaped.replace(/(^|\s)(@[a-zA-Z0-9._-]+)/g, '$1<span class="mention">$2</span>');
  }

  statusColor(s: string): 'blue' | 'green' | 'amber' | 'neutral' {
    if (s === 'DONE') return 'green';
    if (s === 'IN_PROGRESS') return 'blue';
    return 'neutral';
  }

  priorityIcon(p: string): string {
    if (p === 'HIGH' || p === 'HIGHEST') return 'arrow_upward';
    if (p === 'LOW' || p === 'LOWEST') return 'arrow_downward';
    return 'drag_handle';
  }

  typeIcon(t: string): string {
    if (t === 'BUG') return 'bug_report';
    if (t === 'STORY') return 'auto_stories';
    return 'task_alt';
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

  private load(id: string) {
    forkJoin({
      issue: this.api.get<IssueModel>(`/issues/${id}`),
      comments: this.api.get<CommentModel[]>(`/comments/issue/${id}`),
      attachments: this.api.get<AttachmentModel[]>(`/attachments/issue/${id}`),
      activities: this.api.get<ActivityModel[]>(`/activities/entity/${id}`)
    }).subscribe(({ issue, comments, attachments, activities }) => {
      this.issue.set(issue);
      this.comments.set(comments || []);
      this.attachments.set(attachments || []);
      this.activities.set(activities || []);
    });
  }

  private loadComments(issueId: string) {
    this.api.get<CommentModel[]>(`/comments/issue/${issueId}`).subscribe(c => {
      this.comments.set(c || []);
    });
  }

  private loadMentionUsers() {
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

  sprintJourney(issue: IssueModel): string {
    const history = issue.sprintHistory || [];
    if (!history.length) return '';
    return history.map((entry) => `Sprint ${entry.sprintId.slice(-4)}`).join(' -> ');
  }
}

interface MentionOption {
  id: string;
  name: string;
  username: string;
}
