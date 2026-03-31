import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, finalize, map, of, shareReplay, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiService } from './api.service';

interface AuthPayload {
  accessToken: string;
  user: {
    id: string;
    name: string;
    organizationId: string;
    role: string;
    email: string;
  };
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenSignal = signal<string | null>(null);
  private refreshRequest$: Observable<string> | null = null;

  constructor(
    private readonly api: ApiService,
    private readonly http: HttpClient
  ) {}

  token() {
    return this.tokenSignal();
  }

  accessToken() {
    return this.tokenSignal();
  }

  setAccessToken(token: string | null) {
    this.tokenSignal.set(token);
  }

  isAuthenticated() {
    return !!this.tokenSignal();
  }

  login(email: string, password: string) {
    return this.api.post<AuthPayload>('/auth/login', { email, password }).pipe(
      tap((result) => {
        this.applyAuthPayload(result);
      })
    );
  }

  signup(name: string, email: string, password: string, organizationName: string) {
    return this.api.post<AuthPayload>('/auth/signup', {
      name,
      email,
      password,
      organizationName
    });
  }

  refreshAccessToken(): Observable<string> {
    if (this.refreshRequest$) {
      return this.refreshRequest$;
    }

    this.refreshRequest$ = this.http
      .post<AuthPayload>(`${environment.apiBaseUrl}/auth/refresh`, {}, { withCredentials: true })
      .pipe(
        tap((result) => this.applyAuthPayload(result)),
        map((result) => result.accessToken),
        catchError((error) => {
          this.clearSession();
          return throwError(() => error);
        }),
        finalize(() => {
          this.refreshRequest$ = null;
        }),
        shareReplay(1)
      );

    return this.refreshRequest$;
  }

  bootstrapSession(): Observable<boolean> {
    if (this.isAuthenticated()) {
      return of(true);
    }
    return this.refreshAccessToken().pipe(
      map(() => true),
      catchError(() => of(false))
    );
  }

  logout() {
    return this.http.post(`${environment.apiBaseUrl}/auth/logout`, {}, { withCredentials: true }).pipe(
      catchError(() => of(null)),
      tap(() => this.clearSession()),
      map(() => undefined)
    );
  }

  clearSession() {
    localStorage.removeItem('user');
    this.tokenSignal.set(null);
  }

  private applyAuthPayload(payload: AuthPayload) {
    this.tokenSignal.set(payload.accessToken);
    localStorage.setItem('user', JSON.stringify(payload.user));
  }
}
