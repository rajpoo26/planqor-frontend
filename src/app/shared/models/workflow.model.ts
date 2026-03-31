export type WorkflowStatus = string;

export interface WorkflowTransitionModel {
  from: WorkflowStatus;
  to: WorkflowStatus[];
}

export interface IssueWorkflowModel {
  states: WorkflowStatus[];
  transitions: WorkflowTransitionModel[];
}

export const DEFAULT_ISSUE_WORKFLOW: IssueWorkflowModel = {
  states: ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'],
  transitions: [
    { from: 'TODO', to: ['IN_PROGRESS'] },
    { from: 'IN_PROGRESS', to: ['IN_REVIEW', 'TODO'] },
    { from: 'IN_REVIEW', to: ['IN_PROGRESS', 'DONE'] },
    { from: 'DONE', to: ['IN_REVIEW'] }
  ]
};
