import { Injectable } from '@angular/core';
import { ApiService } from './api.service';

interface MemberModel {
  _id: string;
  name: string;
}

@Injectable({ providedIn: 'root' })
export class UserDirectoryService {
  private readonly idToName = new Map<string, string>();
  private loading = false;
  private loadedOrgId: string | null = null;

  constructor(private readonly api: ApiService) {}

  displayName(value: string | null | undefined): string {
    if (!value) return '';
    this.ensureLoaded();
    return this.idToName.get(value) || value;
  }

  private ensureLoaded() {
    const orgId = this.getOrganizationId();
    if (!orgId) return;
    if (this.loading) return;
    if (this.loadedOrgId === orgId && this.idToName.size > 0) return;

    if (this.loadedOrgId !== orgId) {
      this.idToName.clear();
    }

    this.loading = true;
    this.api.get<MemberModel[]>(`/organizations/${orgId}/members`).subscribe({
      next: (members) => {
        this.idToName.clear();
        (members || []).forEach((member) => {
          this.idToName.set(member._id, member.name);
        });
        this.loadedOrgId = orgId;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  private getOrganizationId(): string {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}') as { organizationId?: string };
      return user.organizationId || '';
    } catch {
      return '';
    }
  }
}
