import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

export const adminGuard: CanActivateFn = () => {
  const router = inject(Router);
  const raw = localStorage.getItem('user');
  if (!raw) {
    router.navigateByUrl('/dashboard');
    return false;
  }
  try {
    const user = JSON.parse(raw) as { role?: string };
    if (user.role === 'ADMIN') return true;
  } catch {
    // ignore
  }
  router.navigateByUrl('/dashboard');
  return false;
};
