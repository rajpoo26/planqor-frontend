import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { BackgroundSyncService } from './background-sync.service';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly backgroundSyncService = inject(BackgroundSyncService);
  private readonly baseUrl = environment.apiBaseUrl;

  get<T>(path: string, params?: Record<string, string | number | boolean>) {
    const httpParams = new HttpParams({
      fromObject: (params || {}) as Record<string, string>
    });
    return this.http.get<T>(`${this.baseUrl}${path}`, { params: httpParams, withCredentials: true });
  }

  post<T>(path: string, payload: unknown) {
    return this.http.post<T>(`${this.baseUrl}${path}`, payload, { withCredentials: true }).pipe(
      catchError((error) => this.queueAndRethrow<T>('POST', path, payload, error))
    );
  }

  patch<T>(path: string, payload: unknown) {
    return this.http.patch<T>(`${this.baseUrl}${path}`, payload, { withCredentials: true }).pipe(
      catchError((error) => this.queueAndRethrow<T>('PATCH', path, payload, error))
    );
  }

  delete<T>(path: string) {
    return this.http.delete<T>(`${this.baseUrl}${path}`, { withCredentials: true }).pipe(
      catchError((error) => this.queueAndRethrow<T>('DELETE', path, undefined, error))
    );
  }

  private queueAndRethrow<T>(
    method: 'POST' | 'PATCH' | 'DELETE',
    path: string,
    payload: unknown,
    error: unknown
  ) {
    const isOffline =
      !navigator.onLine ||
      (typeof error === 'object' &&
        error !== null &&
        'status' in error &&
        Number((error as { status?: number }).status) === 0);
    if (isOffline) {
      this.backgroundSyncService.enqueue(method, path, payload);
    }
    return throwError(() => error);
  }
}
