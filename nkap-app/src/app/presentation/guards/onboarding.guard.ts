import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SqliteBalanceRepository } from '@infra/repositories/sqlite-balance.repository';

export const onboardingGuard: CanActivateFn = async () => {
    const balanceRepo = inject(SqliteBalanceRepository);
    const router = inject(Router);

    try {
        const balance = await balanceRepo.get();
        if (balance && balance.userName) {
            return true;
        }
        router.navigate(['/onboarding']);
        return false;
    } catch (e) {
        router.navigate(['/onboarding']);
        return false;
    }
};
