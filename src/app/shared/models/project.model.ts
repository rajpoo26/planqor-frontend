import { IssueWorkflowModel } from './workflow.model';

export interface ProjectModel {
  _id: string;
  name: string;
  icon?: string;
  description?: string;
  organizationId: string;
  owner: string;
  members: string[];
  sprintPrefix?: string;
  issuePrefix?: string;
  sprintConfig?: {
    durationType: 'weekly' | 'bi-weekly' | 'monthly' | 'custom';
    durationDays?: number;
    autoStartNextSprint: boolean;
  };
  workflow?: IssueWorkflowModel;
  enabledModules?: string[];
  starredBy?: string[];
  createdAt?: string;
}
