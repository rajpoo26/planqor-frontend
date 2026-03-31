export interface ActivityModel {
  _id: string;
  organizationId: string;
  entityType: string;
  entityId: string;
  action: string;
  performedBy: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}
