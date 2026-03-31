export interface ProjectMemberModel {
  _id: string;
  userId: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'MANAGER' | 'MEMBER' | 'VIEWER' | 'DEVELOPER';
  status: 'INVITED' | 'ACTIVE' | 'REMOVED';
  invitedBy?: string | null;
  createdAt?: string;
  updatedAt?: string;
}
