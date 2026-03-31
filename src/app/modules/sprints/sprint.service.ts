import { Injectable } from '@angular/core';
import { BehaviorSubject, finalize, tap } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { SprintBoardState, SprintModel } from '../../shared/models/sprint.model';

const EMPTY_STATE: SprintBoardState = {
  active: null,
  upcoming: [],
  completed: []
};

@Injectable({ providedIn: 'root' })
export class SprintService {
  private readonly stateSubject = new BehaviorSubject<SprintBoardState>(EMPTY_STATE);
  private readonly loadingSubject = new BehaviorSubject<boolean>(false);
  private readonly errorSubject = new BehaviorSubject<string>('');
  private projectId = '';

  readonly state$ = this.stateSubject.asObservable();
  readonly loading$ = this.loadingSubject.asObservable();
  readonly error$ = this.errorSubject.asObservable();

  constructor(private readonly api: ApiService) {}

  load(projectId: string) {
    this.projectId = projectId;
    this.loadingSubject.next(true);
    this.errorSubject.next('');
    return this.api.get<SprintBoardState>(`/projects/${projectId}/sprints`).pipe(
      tap((state) => this.stateSubject.next(this.normalize(state))),
      finalize(() => this.loadingSubject.next(false))
    );
  }

  completeSprint(sprintId: string) {
    this.loadingSubject.next(true);
    return this.api.patch<SprintBoardState>(`/sprints/${sprintId}/complete`, {}).pipe(
      tap((state) => this.stateSubject.next(this.normalize(state))),
      finalize(() => this.loadingSubject.next(false))
    );
  }

  startSprint(sprintId: string) {
    this.loadingSubject.next(true);
    return this.api.post<SprintBoardState>(`/sprints/${sprintId}/start`, {}).pipe(
      tap((state) => this.stateSubject.next(this.normalize(state))),
      finalize(() => this.loadingSubject.next(false))
    );
  }

  moveItem(issueId: string, targetSprintId: string) {
    return this.api.patch(`/items/${issueId}/move-sprint`, { targetSprintId });
  }

  setError(message: string) {
    this.errorSubject.next(message);
  }

  getStateSnapshot() {
    return this.stateSubject.value;
  }

  replaceState(next: SprintBoardState) {
    this.stateSubject.next(this.normalize(next));
  }

  private normalize(state?: SprintBoardState): SprintBoardState {
    return {
      active: state?.active || null,
      upcoming: [...(state?.upcoming || [])].sort((a, b) => a.sprintNumber - b.sprintNumber),
      completed: [...(state?.completed || [])].sort((a, b) => b.sprintNumber - a.sprintNumber)
    };
  }
}
