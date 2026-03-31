import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-badge',
  standalone: true,
  template: `<span class="badge" [class]="'badge badge--' + color">{{ label }}</span>`,
  styles: [
    `
      .badge {
        display: inline-block;
        font-size: 0.6875rem;
        font-weight: 600;
        padding: 2px 8px;
        border-radius: 3px;
        text-transform: uppercase;
        line-height: 1.4;
      }

      .badge--blue {
        background: #deebff;
        color: #0747a6;
      }

      .badge--green {
        background: #e3fcef;
        color: #006644;
      }

      .badge--amber {
        background: #fff7d6;
        color: #974f0c;
      }

      .badge--red {
        background: #ffebe6;
        color: #bf2600;
      }

      .badge--neutral {
        background: #dfe1e6;
        color: #42526e;
      }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppBadgeComponent {
  @Input() label = '';
  @Input() color: 'blue' | 'green' | 'amber' | 'red' | 'neutral' = 'neutral';
}
