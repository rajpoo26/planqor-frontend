import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

type SyncMethod = 'POST' | 'PATCH' | 'DELETE';

interface QueuedRequest {
  id: string;
  method: SyncMethod;
  path: string;
  payload?: unknown;
  createdAt: number;
}

@Injectable({ providedIn: 'root' })
export class BackgroundSyncService {
  private readonly key = 'planqor.api.sync.queue';
  private readonly baseUrl = environment.apiBaseUrl;

  constructor(private readonly http: HttpClient) {}

  init(): void {
    window.addEventListener('online', () => {
      this.flushQueue();
    });
    if (navigator.onLine) {
      this.flushQueue();
    }
  }

  enqueue(method: SyncMethod, path: string, payload?: unknown): void {
    const queue = this.readQueue();
    queue.push({
      id: crypto.randomUUID(),
      method,
      path,
      payload,
      createdAt: Date.now()
    });
    localStorage.setItem(this.key, JSON.stringify(queue));
  }

  async flushQueue(): Promise<void> {
    if (!navigator.onLine) return;
    const queue = this.readQueue();
    if (!queue.length) return;

    const remaining: QueuedRequest[] = [];
    for (const request of queue) {
      try {
        await this.execute(request);
      } catch {
        remaining.push(request);
      }
    }
    localStorage.setItem(this.key, JSON.stringify(remaining));
  }

  private readQueue(): QueuedRequest[] {
    const raw = localStorage.getItem(this.key);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw) as QueuedRequest[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private execute(request: QueuedRequest): Promise<unknown> {
    const url = `${this.baseUrl}${request.path}`;
    const options = { withCredentials: true };
    if (request.method === 'POST') {
      return firstValueFrom(this.http.post(url, request.payload, options));
    }
    if (request.method === 'PATCH') {
      return firstValueFrom(this.http.patch(url, request.payload, options));
    }
    return firstValueFrom(this.http.delete(url, options));
  }
}
