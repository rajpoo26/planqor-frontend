import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { NotificationItem, NotificationService } from '../../../core/services/notification.service';
import { AppEmptyStateComponent } from '../../../shared/ui/components/app-empty-state.component';
import { AppPageHeaderComponent } from '../../../shared/ui/components/app-page-header.component';

@Component({
  selector: 'app-notification-center',
  standalone: true,
  imports: [CommonModule, TranslateModule, MatIconModule, MatButtonModule, AppPageHeaderComponent, AppEmptyStateComponent],
  template: `
    <app-page-header [title]="'NOTIFICATIONS.TITLE' | translate">
      <span class="badge" *ngIf="ns.unreadCount() > 0">{{ ns.unreadCount() }} unread</span>
    </app-page-header>

    <section class="list" *ngIf="ns.notifications().length; else emptyState">
      <div
        *ngFor="let n of ns.notifications(); trackBy: trackById"
        class="row"
        [class.row--unread]="!n.isRead"
        (click)="openEntity(n)"
      >
        <div class="row-icon"><mat-icon>{{ iconForType(n.type) }}</mat-icon></div>
        <div class="row-body">
          <span class="row-msg">{{ n.message }}</span>
          <div class="row-meta">
            <span class="row-type">{{ n.type }}</span>
            <span *ngIf="n.createdAt">{{ n.createdAt | date: 'MMM d, h:mm a' }}</span>
          </div>
        </div>
        <button mat-icon-button (click)="read(n._id); $event.stopPropagation()" *ngIf="!n.isRead">
          <mat-icon>done</mat-icon>
        </button>
      </div>
    </section>

    <ng-template #emptyState>
      <app-empty-state icon="notifications_none" [message]="'NOTIFICATIONS.EMPTY' | translate" />
    </ng-template>
  `,
  styles: [
    `
      .badge {
        font-size: var(--font-xs);
        background: var(--brand-color);
        color: #fff;
        padding: 2px 8px;
        border-radius: 10px;
        font-weight: 600;
      }

      .list {
        display: flex;
        flex-direction: column;
        background: var(--surface-color);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md);
        overflow: hidden;
      }

      .row {
        display: flex;
        align-items: center;
        gap: var(--space-3);
        padding: var(--space-3) var(--space-4);
        border-bottom: 1px solid var(--border-color);
        cursor: pointer;
        transition: background 80ms ease;
      }

      .row:last-child {
        border-bottom: none;
      }

      .row:hover {
        background: color-mix(in srgb, var(--brand-color) 4%, transparent);
      }

      .row--unread {
        background: color-mix(in srgb, var(--brand-color) 6%, transparent);
      }

      .row--unread .row-msg {
        font-weight: 600;
      }

      .row-icon {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: var(--brand-color-soft);
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--brand-color);
        flex-shrink: 0;
      }

      .row-icon mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
      }

      .row-body {
        flex: 1;
        min-width: 0;
      }

      .row-msg {
        font-size: var(--font-md);
        display: block;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .row-meta {
        display: flex;
        gap: var(--space-2);
        font-size: var(--font-xs);
        color: var(--muted-color);
        margin-top: 2px;
      }

      .row-type {
        text-transform: uppercase;
        font-weight: 600;
        letter-spacing: 0.3px;
      }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class NotificationCenterComponent implements OnInit {
  readonly ns = inject(NotificationService);
  private readonly router = inject(Router);

  ngOnInit(): void { this.ns.load().subscribe(); }

  read(id: string) { this.ns.markRead(id).subscribe(); }

  openEntity(n: NotificationItem) {
    if (!n.isRead) this.ns.markRead(n._id).subscribe();
    const eid = n.entityId;
    if (!eid) { this.router.navigateByUrl('/notifications'); return; }
    const t = n.type.toLowerCase();
    if (t.includes('project')) { this.router.navigate(['/projects', eid]); return; }
    if (t.includes('issue') || t.includes('comment')) { this.router.navigate(['/issues', eid]); return; }
    this.router.navigateByUrl('/notifications');
  }

  trackById(_: number, n: NotificationItem) { return n._id; }

  iconForType(type: string): string {
    const t = type.toLowerCase();
    if (t.includes('comment')) return 'chat_bubble_outline';
    if (t.includes('assign')) return 'person_add';
    if (t.includes('issue')) return 'task_alt';
    return 'notifications_none';
  }
}
