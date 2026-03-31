export type IssueStatus = string;
export type IssueType = 'BUG' | 'TASK' | 'STORY' | 'EPIC';

export interface IssueModel {
  _id: string;
  title: string;
  description?: string;
  projectId: string;
  issueNumber?: number;
  issueKey?: string;
  organizationId?: string;
  type: IssueType;
  status: IssueStatus;
  priority: string;
  reporter?: string;
  assignee?: string;
  labels: string[];
  sprintId?: string;
  carryForwardCount?: number;
  sprintHistory?: Array<{
    sprintId: string;
    enteredAt: string;
    exitedAt?: string;
    reason: 'created' | 'moved' | 'carry-forward';
  }>;
  position: number;
  epicId?: string;
  epicColor?: string;
  customFields?: Record<string, string | number | string[] | null>;
  updatedAt?: string;
  createdAt?: string;
}
