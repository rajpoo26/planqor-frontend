export type ProjectCustomFieldType = 'text' | 'number' | 'select' | 'multi-select' | 'date';

export interface ProjectCustomFieldModel {
  _id: string;
  projectId: string;
  name: string;
  type: ProjectCustomFieldType;
  options: string[];
  required: boolean;
  createdAt?: string;
}
