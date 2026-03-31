import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-tag',
  standalone: true,
  template: `
    <span
      class="tag"
      [style.background]="backgroundStyle"
      [style.borderColor]="borderColor"
      [style.color]="textColor"
    >
      {{ label }}
    </span>
  `,
  styles: [
    `
      .tag {
        display: inline-block;
        font-size: 0.6875rem;
        font-weight: 600;
        letter-spacing: 0.02em;
        padding: 2px 7px;
        border-radius: 999px;
        border: 1px solid var(--border-color);
        white-space: nowrap;
        transition: transform 100ms ease, filter 100ms ease;
      }

      .tag:hover {
        transform: translateY(-1px);
        filter: saturate(1.08);
      }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppTagComponent {
  @Input() label = '';

  get backgroundStyle(): string {
    const hue = this.labelHue(this.label);
    return `hsl(${hue} 78% 96%)`;
  }

  get borderColor(): string {
    const hue = this.labelHue(this.label);
    return `hsl(${hue} 54% 76%)`;
  }

  get textColor(): string {
    const hue = this.labelHue(this.label);
    return `hsl(${hue} 42% 32%)`;
  }

  private labelHue(value: string): number {
    let hash = 0;
    for (let i = 0; i < value.length; i += 1) {
      hash = (hash * 33 + value.charCodeAt(i)) | 0;
    }
    return Math.abs(hash) % 360;
  }
}
