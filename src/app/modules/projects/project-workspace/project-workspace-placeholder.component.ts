import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AppEmptyStateComponent } from '../../../shared/ui/components/app-empty-state.component';

@Component({
  selector: 'app-project-workspace-placeholder',
  standalone: true,
  imports: [CommonModule, AppEmptyStateComponent],
  template: `
    <app-empty-state icon="construction" [message]="message" />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProjectWorkspacePlaceholderComponent {
  private readonly route = inject(ActivatedRoute);

  get message(): string {
    const title = (this.route.snapshot.data['title'] as string) || 'This module';
    return `${title} module is coming soon.`;
  }
}
