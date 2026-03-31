import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [CommonModule],
  template: `
    <header class="ph">
      <div class="ph__text">
        <h1 class="ph__title">{{ title }}</h1>
        <p class="ph__subtitle" *ngIf="subtitle">{{ subtitle }}</p>
      </div>
      <div class="ph__actions">
        <ng-content />
      </div>
    </header>
  `,
  styles: [
    `
      .ph {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--space-3);
        margin-bottom: var(--space-5);
      }

      .ph__title {
        font-size: var(--font-xl);
        font-weight: 600;
      }

      .ph__subtitle {
        margin: 2px 0 0;
        color: var(--muted-color);
        font-size: var(--font-sm);
      }

      .ph__actions {
        display: flex;
        gap: var(--space-2);
        align-items: center;
      }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppPageHeaderComponent {
  @Input() title = '';
  @Input() subtitle = '';
}
