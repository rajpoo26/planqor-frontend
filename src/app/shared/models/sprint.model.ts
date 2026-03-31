export type SprintStatus = 'upcoming' | 'active' | 'completed';

export interface SprintModel {
  _id: string;
  projectId: string;
  name: string;
  prefix: string;
  sprintNumber: number;
  startDate?: string;
  endDate?: string;
  status: SprintStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface SprintBoardState {
  active: SprintModel | null;
  upcoming: SprintModel[];
  completed: SprintModel[];
}
