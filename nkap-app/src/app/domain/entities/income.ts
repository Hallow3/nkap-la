// === Entity: Income (Entrée) ===

export type IncomeType = 'ravitaillement' | 'emprunt';

export interface Income {
    id: number;
    type: IncomeType;
    amount: number;
    source: string;
    note: string | null;
    createdAt: string; // ISO datetime
}

export interface CreateIncomeDTO {
    type: IncomeType;
    amount: number;
    source: string;
    note?: string;
    createdAt?: string;
}
