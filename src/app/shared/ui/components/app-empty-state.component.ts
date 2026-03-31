import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <div class="empty">
      <mat-icon>{{ icon }}</mat-icon>
      <p>{{ message }}</p>
    </div>
  `,
  styles: [
    `
      .empty {
        border: 1px dashed var(--border-color);
        border-radius: var(--radius-md);
        padding: var(--space-6) var(--space-4);
        color: var(--muted-color);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--space-2);
        font-size: var(--font-sm);
        text-align: center;
      }

      mat-icon {
        font-size: 32px;
        width: 32px;
        height: 32px;
        opacity: 0.5;
      }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppEmptyStateComponent {
  @Input() icon = 'inbox';
  @Input() message = '';
}
