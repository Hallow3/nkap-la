// === Entity: Balance ===
import { Currency } from '../value-objects/money';

export interface Balance {
    id: number;
    initialAmount: number;
    currentAmount: number;
    criticalThreshold: number;
    currency: Currency;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateBalanceDTO {
    initialAmount: number;
    criticalThreshold: number;
    currency?: Currency;
}
