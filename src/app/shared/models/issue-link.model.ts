import { IssueModel } from './issue.model';

export type IssueLinkType = 'blocks' | 'relates_to' | 'duplicates';

export interface IssueLinkModel {
  _id: string;
  type: IssueLinkType;
  direction: 'outward' | 'inward';
  issue: IssueModel;
}
