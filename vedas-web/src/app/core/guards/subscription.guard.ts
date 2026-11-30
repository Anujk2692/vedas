import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { SubscriptionService } from '../services/subscription.service';

export const subscriptionGuard: CanActivateFn = (route, state) => {
  const sub = inject(SubscriptionService);
  const router = inject(Router);
  const moduleCode = (route.data?.['moduleCode'] as string | undefined) || 'ALL';
  return sub.checkAccess(moduleCode).pipe(
    map(active =>
      active
        ? true
        : router.createUrlTree(['/subscription'], {
            queryParams: { locked: '1', module: moduleCode, redirect: state.url },
          }),
    ),
  );
};
