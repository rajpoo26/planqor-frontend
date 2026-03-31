import { inject } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivateChildFn,
  CanActivateFn,
  Router,
  UrlTree
} from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { ApiService } from '../core/services/api.service';

function extractProjectId(route: ActivatedRouteSnapshot): string {
  return (
    route.paramMap.get('projectId') ||
    route.paramMap.get('id') ||
    route.parent?.paramMap.get('projectId') ||
    route.parent?.paramMap.get('id') ||
    ''
  );
}

function validateProjectAccess(projectId: string) {
  const api = inject(ApiService);
  const router = inject(Router);
  if (!projectId || projectId === 'default') return of(true);
  return api.get(`/projects/${projectId}`).pipe(
    map(() => true),
    catchError(() => of(router.parseUrl('/projects') as UrlTree))
  );
}

export const projectAccessGuard: CanActivateFn = (route) => {
  const projectId = extractProjectId(route);
  return validateProjectAccess(projectId);
};

export const projectAccessChildGuard: CanActivateChildFn = (childRoute) => {
  const projectId = extractProjectId(childRoute);
  return validateProjectAccess(projectId);
};

/**
 * Guard for routes like /issues/:id where we validate via the backend API.
 * The backend returns 403 if the user lacks project membership for the issue.
 */
export const issueAccessGuard: CanActivateFn = (route) => {
  const api = inject(ApiService);
  const router = inject(Router);
  const issueId = route.paramMap.get('id') || '';
  if (!issueId) return of(router.parseUrl('/projects') as UrlTree);
  return api.get(`/issues/${issueId}`).pipe(
    map(() => true),
    catchError(() => of(router.parseUrl('/projects') as UrlTree))
  );
};

/**
 * Guard for routes like /sprint/:id where we validate via the backend API.
 * The backend returns 403 if the user lacks project membership for the sprint's project.
 */
export const sprintAccessGuard: CanActivateFn = (route) => {
  const api = inject(ApiService);
  const router = inject(Router);
  const sprintId = route.paramMap.get('id') || '';
  if (!sprintId) return of(router.parseUrl('/projects') as UrlTree);
  return api.get(`/sprints/${sprintId}`).pipe(
    map(() => true),
    catchError(() => of(router.parseUrl('/projects') as UrlTree))
  );
};
