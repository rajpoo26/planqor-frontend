import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, catchError, finalize, shareReplay, switchMap, throwError } from 'rxjs';
import { AuthService } from '../core/services/auth.service';

const AUTH_BYPASS_PATHS = ['/auth/login', '/auth/signup', '/auth/refresh', '/auth/logout'];
let refreshInFlight$: Observable<string> | null = null;

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const shouldBypass = AUTH_BYPASS_PATHS.some((path) => req.url.includes(path));
  const token = authService.accessToken();

  const request = !shouldBypass && token
    ? req.clone({
        setHeaders: { Authorization: `Bearer ${token}` }
      })
    : req;

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      if (shouldBypass || error.status !== 401) {
        return throwError(() => error);
      }

      if (!refreshInFlight$) {
        refreshInFlight$ = authService.refreshAccessToken().pipe(
          shareReplay(1),
          finalize(() => {
            refreshInFlight$ = null;
          })
        );
      }

      return refreshInFlight$.pipe(
        switchMap((nextToken) => {
          const retried = req.clone({
            setHeaders: { Authorization: `Bearer ${nextToken}` }
          });
          return next(retried);
        }),
        catchError((refreshError) => {
          authService.clearSession();
          return throwError(() => refreshError);
        })
      );
    })
  );
};
