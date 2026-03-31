import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="card" [class.card--clickable]="clickable">
      <div class="card__header" *ngIf="title || subtitle">
        <h3 class="card__title">{{ title }}</h3>
        <p class="card__subtitle" *ngIf="subtitle">{{ subtitle }}</p>
      </div>
      <ng-content />
    </section>
  `,
  styles: [
    `
      .card {
        background: var(--surface-color);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md);
        box-shadow: var(--shadow-xs);
        padding: var(--space-4);
      }

      .card--clickable {
        cursor: pointer;
        transition: box-shadow 100ms ease, transform 100ms ease;
      }

      .card--clickable:hover {
        box-shadow: var(--shadow-sm);
        transform: translateY(-1px);
      }

      .card__header {
        margin-bottom: var(--space-3);
      }

      .card__title {
        font-size: var(--font-md);
        font-weight: 600;
      }

      .card__subtitle {
        margin: 2px 0 0;
        color: var(--muted-color);
        font-size: var(--font-sm);
      }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppCardComponent {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() clickable = false;
}
