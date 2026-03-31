import { Injectable } from '@angular/core';
import { ApiService } from '../../core/services/api.service';
import { IssueModel } from '../../shared/models/issue.model';

@Injectable({ providedIn: 'root' })
export class IssueService {
  constructor(private readonly api: ApiService) {}

  createIssue(projectId: string, payload: { title: string; description?: string; type?: string; status?: string; priority?: string }) {
    return this.api.post<IssueModel>(`/projects/${projectId}/issues`, payload);
  }

  getIssues(projectId: string, params?: Record<string, string | number | boolean>) {
    return this.api.get<IssueModel[]>(`/projects/${projectId}/issues`, params);
  }

  moveIssue(issueId: string, targetSprintId: string, position?: number) {
    return this.api.patch<IssueModel>(`/items/${issueId}/move-sprint`, { targetSprintId, position });
  }

  moveToBacklog(issueId: string, position?: number) {
    return this.api.patch<IssueModel>(`/issues/${issueId}/move-to-backlog`, { position });
  }
}
