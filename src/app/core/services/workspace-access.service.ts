import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { ApiService } from './api.service';

export interface WorkspaceAccessState {
  hasOrganizationAccess: boolean;
  hasProjects: boolean;
  projectCount?: number;
}

const DEFAULT_WORKSPACE_STATE: WorkspaceAccessState = {
  hasOrganizationAccess: true,
  hasProjects: true,
  projectCount: 0
};

@Injectable({ providedIn: 'root' })
export class WorkspaceAccessService {
  private readonly workspaceStateSubject = new BehaviorSubject<WorkspaceAccessState>(
    DEFAULT_WORKSPACE_STATE
  );
  readonly workspaceState$ = this.workspaceStateSubject.asObservable();
  private inFlight = false;

  constructor(private readonly api: ApiService) {}

  get snapshot(): WorkspaceAccessState {
    return this.workspaceStateSubject.value;
  }

  load(): Observable<WorkspaceAccessState> {
    this.inFlight = true;
    return this.api.get<WorkspaceAccessState>('/users/me/workspace').pipe(
      tap({
        next: (state) => {
          this.workspaceStateSubject.next({
            hasOrganizationAccess: !!state?.hasOrganizationAccess,
            hasProjects: !!state?.hasProjects,
            projectCount: state?.projectCount || 0
          });
          this.inFlight = false;
        },
        error: () => {
          this.workspaceStateSubject.next({
            hasOrganizationAccess: false,
            hasProjects: false,
            projectCount: 0
          });
          this.inFlight = false;
        }
      })
    );
  }

  ensureLoaded(): void {
    if (this.inFlight) return;
    this.load().subscribe({
      next: () => undefined,
      error: () => undefined
    });
  }
}
