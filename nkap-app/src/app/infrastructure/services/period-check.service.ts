// === Period Check Service ===
// Checks for expired recurring budgets and auto-renews them.
// Called at app startup and optionally via "New Month" button in Settings.

import { Injectable, inject } from '@angular/core';
import { SqliteBudgetRepository } from '@infra/repositories/sqlite-budget.repository';
import { AppRefreshService } from './app-refresh.service';
import { Budget } from '@domain/entities';

@Injectable({ providedIn: 'root' })
export class PeriodCheckService {
    private budgetRepo = inject(SqliteBudgetRepository);
    private refreshService = inject(AppRefreshService);

    /**
     * Check all recurring budgets and renew expired ones.
     * Returns the number of budgets renewed.
     */
    async checkAndRenew(): Promise<number> {
        const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
        const budgets = await this.budgetRepo.findAll();
        let renewedCount = 0;

        for (const budget of budgets) {
            if (!budget.isRecurring) continue;
            if (!budget.periodEnd) continue;

            // Check if period has expired
            if (budget.periodEnd < today) {
                console.log('[NKAP] PeriodCheck: budget id=', budget.id, 'expired', budget.periodEnd, '< today', today);
                await this.renewBudget(budget);
                renewedCount++;
            }
        }

        if (renewedCount > 0) {
            console.log('[NKAP] PeriodCheck: renewed', renewedCount, 'budgets');
            this.refreshService.triggerRefresh();
        }

        return renewedCount;
    }

    /**
     * Force renew ALL recurring budgets (used by "New Month" button).
     * Resets spent to 0 and advances dates.
     */
    async forceRenewAll(): Promise<number> {
        const budgets = await this.budgetRepo.findAll();
        let renewedCount = 0;

        for (const budget of budgets) {
            if (!budget.isRecurring) continue;
            await this.renewBudget(budget);
            renewedCount++;
        }

        if (renewedCount > 0) {
            this.refreshService.triggerRefresh();
        }

        return renewedCount;
    }

    /**
     * Renew a single budget: reset spent to 0, advance period dates.
     */
    private async renewBudget(budget: Budget): Promise<void> {
        const { newStart, newEnd } = this.computeNextPeriod(
            budget.periodStart,
            budget.periodEnd,
            budget.frequency
        );

        // Reset spent and advance dates in-place (we don't create a new record)
        await this.budgetRepo.updateSpent(budget.id, 0);
        await this.budgetRepo.update(budget.id, {
            periodStart: newStart,
            periodEnd: newEnd,
        });

        console.log('[NKAP] PeriodCheck: renewed budget id=', budget.id,
            'new period:', newStart, '->', newEnd);
    }

    /**
     * Calculate the next period based on frequency.
     */
    private computeNextPeriod(
        periodStart: string,
        periodEnd: string,
        frequency: string | null
    ): { newStart: string; newEnd: string } {
        const start = new Date(periodStart);
        const end = new Date(periodEnd);

        switch (frequency) {
            case 'weekly': {
                start.setDate(start.getDate() + 7);
                end.setDate(end.getDate() + 7);
                break;
            }
            case 'yearly': {
                start.setFullYear(start.getFullYear() + 1);
                end.setFullYear(end.getFullYear() + 1);
                break;
            }
            case 'monthly':
            default: {
                // Advance by 1 month
                start.setMonth(start.getMonth() + 1);
                // End = last day of the new start month
                const newEnd = new Date(start.getFullYear(), start.getMonth() + 1, 0);
                return {
                    newStart: start.toISOString().split('T')[0],
                    newEnd: newEnd.toISOString().split('T')[0],
                };
            }
        }

        return {
            newStart: start.toISOString().split('T')[0],
            newEnd: end.toISOString().split('T')[0],
        };
    }
}
