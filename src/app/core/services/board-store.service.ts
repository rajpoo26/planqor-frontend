import { Injectable, signal, computed } from '@angular/core';
import { Subject, debounceTime } from 'rxjs';
import { ApiService } from './api.service';
import { IssueModel } from '../../shared/models/issue.model';

type StatusBuckets = Record<string, IssueModel[]>;

@Injectable({ providedIn: 'root' })
export class BoardStoreService {
  readonly issues = signal<StatusBuckets>({});
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly isEmpty = computed(() => {
    const buckets = this.issues();
    return !Object.values(buckets).some((items) => (items || []).length > 0);
  });

  private loadSeq = 0;
  private currentProjectId = '';
  private readonly searchSubject = new Subject<Record<string, string | number | boolean>>();

  constructor(private readonly api: ApiService) {
    this.searchSubject.pipe(debounceTime(250)).subscribe((params) => this.fetchIssues(params));
  }

  reset(): void {
    this.loadSeq++;
    this.currentProjectId = '';
    this.issues.set({});
    this.loading.set(false);
    this.error.set(null);
  }

  load(projectId: string, filters: Record<string, string> = {}): void {
    this.currentProjectId = projectId;
    this.loading.set(true);
    this.error.set(null);
    const params: Record<string, string | number | boolean> = { projectId, ...filters };
    this.fetchIssues(params);
  }

  search(projectId: string, filters: Record<string, string>): void {
    this.currentProjectId = projectId;
    const params: Record<string, string | number | boolean> = { projectId, ...filters };
    this.searchSubject.next(params);
  }

  applyIssue(issue: IssueModel): void {
    if (issue.projectId !== this.currentProjectId) return;
    this.issues.update((cur) => {
      const next = this.withoutIssue(cur, issue._id);
      const status = issue.status || 'TODO';
      next[status] = this.reindexColumn([...(next[status] || []), issue].sort((a, b) => a.position - b.position));
      return this.reindexBuckets(next);
    });
  }

  moveOptimistic(issue: IssueModel, targetStatus: string, targetIndex: number): IssueModel {
    const optimistic = { ...issue, status: targetStatus, position: targetIndex };
    this.issues.update((cur) => {
      const next = this.withoutIssue(cur, issue._id);
      const column = [...(next[targetStatus] || [])];
      column.splice(targetIndex, 0, optimistic);
      next[targetStatus] = this.reindexColumn(column);
      return this.reindexBuckets(next);
    });
    return optimistic;
  }

  rollbackMove(original: IssueModel): void {
    this.applyIssue(original);
  }

  private fetchIssues(params: Record<string, string | number | boolean>): void {
    const seq = ++this.loadSeq;
    this.api.get<IssueModel[]>('/issues/search', params).subscribe({
      next: (issues) => {
        if (seq !== this.loadSeq) return;
        const grouped: StatusBuckets = {};
        (issues || []).forEach((issue) => {
          const key = issue.status || 'TODO';
          grouped[key] = grouped[key] || [];
          grouped[key].push(issue);
        });
        const sorted: StatusBuckets = {};
        Object.keys(grouped).forEach((key) => {
          sorted[key] = this.reindexColumn((grouped[key] || []).sort((a, b) => a.position - b.position));
        });
        this.issues.set(sorted);
        this.loading.set(false);
        this.error.set(null);
      },
      error: () => {
        if (seq !== this.loadSeq) return;
        this.error.set('Unable to load board. Please retry.');
        this.loading.set(false);
      }
    });
  }

  private reindexBuckets(buckets: StatusBuckets): StatusBuckets {
    const next: StatusBuckets = {};
    Object.keys(buckets).forEach((key) => {
      next[key] = this.reindexColumn(buckets[key] || []);
    });
    return next;
  }

  private reindexColumn(items: IssueModel[]): IssueModel[] {
    return items.map((item, index) => ({ ...item, position: index }));
  }

  private withoutIssue(cur: StatusBuckets, issueId: string): StatusBuckets {
    const next: StatusBuckets = {};
    Object.keys(cur).forEach((key) => {
      next[key] = (cur[key] || []).filter((item) => item._id !== issueId);
    });
    return next;
  }
}
