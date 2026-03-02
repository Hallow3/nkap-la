// === Value Object: Money ===
// Encapsulates monetary amounts with currency support and safe arithmetic

export type Currency = 'XAF' | 'EUR' | 'USD';

export class Money {
    constructor(
        public readonly amount: number,
        public readonly currency: Currency = 'XAF'
    ) {
        if (amount < 0) {
            throw new Error('Money amount cannot be negative');
        }
    }

    add(other: Money): Money {
        this.assertSameCurrency(other);
        return new Money(this.amount + other.amount, this.currency);
    }

    subtract(other: Money): Money {
        this.assertSameCurrency(other);
        return new Money(Math.max(0, this.amount - other.amount), this.currency);
    }

    isGreaterThan(other: Money): boolean {
        this.assertSameCurrency(other);
        return this.amount > other.amount;
    }

    isLessThan(other: Money): boolean {
        this.assertSameCurrency(other);
        return this.amount < other.amount;
    }

    format(): string {
        return `${this.amount.toLocaleString('fr-FR')} ${this.currency === 'XAF' ? 'FCFA' : this.currency}`;
    }

    private assertSameCurrency(other: Money): void {
        if (this.currency !== other.currency) {
            throw new Error(`Currency mismatch: ${this.currency} vs ${other.currency}`);
        }
    }
}
