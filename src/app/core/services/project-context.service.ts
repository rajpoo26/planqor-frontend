import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ProjectContextService {
  private static readonly LAST_PROJECT_KEY = 'lastOpenedProjectId';
  private readonly currentProjectIdSubject = new BehaviorSubject<string>(
    localStorage.getItem(ProjectContextService.LAST_PROJECT_KEY) || ''
  );

  readonly currentProject$ = this.currentProjectIdSubject.asObservable();

  setProject(projectId: string): void {
    const normalized = (projectId || '').trim();
    if (!normalized) return;
    if (normalized === this.currentProjectIdSubject.value) return;
    this.currentProjectIdSubject.next(normalized);
    localStorage.setItem(ProjectContextService.LAST_PROJECT_KEY, normalized);
  }

  currentProjectId(): string {
    return this.currentProjectIdSubject.value;
  }
}
