import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { distinctUntilChanged, map } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { ProjectContextService } from '../../../core/services/project-context.service';
import { AppPageHeaderComponent } from '../../../shared/ui/components/app-page-header.component';

@Component({
  selector: 'app-project-dashboard',
  standalone: true,
  imports: [CommonModule, TranslateModule, AppPageHeaderComponent],
  template: `
    <app-page-header [title]="'ANALYTICS.TITLE' | translate" />
    <pre>{{ metrics() | json }}</pre>
  `
})
export class ProjectDashboardComponent implements OnInit {
  readonly metrics = signal<Record<string, unknown>>({});

  constructor(
    private readonly api: ApiService,
    private readonly route: ActivatedRoute,
    private readonly projectContext: ProjectContextService,
    private readonly destroyRef: DestroyRef
  ) {}

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        map((params) => params.get('projectId') || ''),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((projectId) => this.handleProjectId(projectId));
  }

  private loadMetrics(projectId: string) {
    this.api.get<Record<string, unknown>>(`/analytics/project/${projectId}`).subscribe((data) => {
      this.metrics.set(data);
    });
  }

  private handleProjectId(projectId: string): void {
    if (!projectId || projectId === 'default') {
      this.api.get<Array<{ _id: string }>>('/projects').subscribe((projects) => {
        const first = projects?.[0]?._id;
        if (!first) return;
        this.projectContext.setProject(first);
        this.loadMetrics(first);
      });
      return;
    }
    this.projectContext.setProject(projectId);
    this.loadMetrics(projectId);
  }
}
