// === App Refresh Service ===
// Central reactive signal that pages listen to for data refresh triggers.
// Use cases call `triggerRefresh()` after any mutation (add/delete/update).
// Pages use Angular `effect()` to react and reload their data.

import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AppRefreshService {
    /**
     * Counter incremented after every data mutation.
     * Any page can watch this signal to know when to reload.
     */
    private readonly _refreshCounter = signal(0);
    readonly refreshCounter = this._refreshCounter.asReadonly();

    /** Call after any CRUD operation that should trigger page refreshes */
    triggerRefresh(): void {
        this._refreshCounter.update(c => c + 1);
        console.log('[NKAP] Refresh triggered, counter=', this._refreshCounter());
    }
}
