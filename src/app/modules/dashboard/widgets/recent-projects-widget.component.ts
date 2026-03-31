import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppAvatarComponent } from '../../../shared/ui/components/app-avatar.component';
import { AppCardComponent } from '../../../shared/ui/components/app-card.component';

export interface RecentProjectWidgetModel {
  _id: string;
  name: string;
  icon?: string;
}

@Component({
  selector: 'app-recent-projects-widget',
  standalone: true,
  imports: [CommonModule, RouterLink, AppCardComponent, AppAvatarComponent],
  template: `
    <app-card title="Recent projects">
      <div class="cards" *ngIf="projects.length; else noProjects">
        <article class="project-card" *ngFor="let project of projects; trackBy: trackProject">
          <div class="project-header">
            <app-avatar [name]="project.name" [size]="26" />
            <strong>{{ project.name }}</strong>
          </div>
          <div class="quick-links">
            <a [routerLink]="['/issues']" [queryParams]="{ projectId: project._id }">My open issues</a>
            <a [routerLink]="['/issues']" [queryParams]="{ projectId: project._id, status: 'DONE' }">Completed issues</a>
            <a [routerLink]="['/projects', project._id, 'board']">Board</a>
          </div>
        </article>
      </div>
      <ng-template #noProjects>
        <p class="muted">No recent projects yet.</p>
      </ng-template>
    </app-card>
  `,
  styles: [`
    .cards {
      display: flex;
      gap: var(--space-2);
      overflow-x: auto;
      padding-bottom: 2px;
    }

    .project-card {
      min-width: 240px;
      border: 1px solid var(--border-color);
      border-radius: var(--radius-sm);
      padding: var(--space-2);
      background: var(--surface-color-elevated);
    }

    .project-header {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      margin-bottom: var(--space-2);
      font-size: var(--font-sm);
    }

    .quick-links {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .quick-links a {
      color: var(--text-color);
      font-size: var(--font-sm);
      text-decoration: underline;
      text-decoration-color: color-mix(in srgb, var(--muted-color) 40%, transparent);
    }

    .quick-links a:hover {
      color: var(--brand-color);
    }

    .muted {
      color: var(--muted-color);
      font-size: var(--font-sm);
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RecentProjectsWidgetComponent {
  @Input() projects: RecentProjectWidgetModel[] = [];

  trackProject(_: number, item: RecentProjectWidgetModel): string {
    return item._id;
  }
}
