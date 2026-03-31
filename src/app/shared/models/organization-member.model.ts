export type OrganizationMemberRole = 'ADMIN' | 'MANAGER' | 'MEMBER' | 'DEVELOPER' | 'VIEWER';

export interface OrganizationMemberModel {
  _id: string;
  memberId?: string;
  userId: string;
  name: string;
  email: string;
  role: OrganizationMemberRole;
  projectIds?: string[];
  status: 'ACTIVE' | 'INVITED' | 'DISABLED';
  invitedBy?: string | null;
  createdAt?: string;
}
