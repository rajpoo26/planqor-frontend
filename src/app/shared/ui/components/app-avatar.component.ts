import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-avatar',
  standalone: true,
  template: `
    <span
      class="avatar"
      [style.width.px]="size"
      [style.height.px]="size"
      [style.font-size.px]="size * 0.42"
      [style.background]="backgroundStyle"
      [style.color]="textColor"
    >
      {{ initials }}
    </span>
  `,
  styles: [
    `
      .avatar {
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-weight: 700;
        user-select: none;
        flex-shrink: 0;
        border: 1px solid color-mix(in srgb, var(--brand-color) 22%, var(--border-color));
        box-shadow: var(--shadow-xs);
        transition: transform 120ms ease, box-shadow 120ms ease;
      }

      .avatar:hover {
        transform: translateY(-1px);
        box-shadow: var(--shadow-sm);
      }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppAvatarComponent {
  @Input() name = '';
  @Input() size = 24;

  get initials(): string {
    const n = this.name.trim();
    if (!n) return 'U';
    const parts = n.split(/\s+/).slice(0, 2);
    return parts.map((p) => p[0].toUpperCase()).join('');
  }

  get backgroundStyle(): string {
    const hue = this.nameHue(this.name);
    return `linear-gradient(135deg, hsl(${hue} 78% 94%), hsl(${(hue + 20) % 360} 82% 88%))`;
  }

  get textColor(): string {
    const hue = this.nameHue(this.name);
    return `hsl(${hue} 58% 28%)`;
  }

  private nameHue(value: string): number {
    let hash = 0;
    for (let i = 0; i < value.length; i += 1) {
      hash = (hash * 31 + value.charCodeAt(i)) | 0;
    }
    return Math.abs(hash) % 360;
  }
}
