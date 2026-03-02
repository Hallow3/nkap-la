// === Value Object: DateRange ===

export class DateRange {
    constructor(
        public readonly start: Date,
        public readonly end: Date
    ) {
        if (start > end) {
            throw new Error('Start date must be before end date');
        }
    }

    contains(date: Date): boolean {
        return date >= this.start && date <= this.end;
    }

    get durationInDays(): number {
        const diff = this.end.getTime() - this.start.getTime();
        return Math.ceil(diff / (1000 * 60 * 60 * 24));
    }

    get isCurrentPeriod(): boolean {
        const now = new Date();
        return this.contains(now);
    }

    static currentMonth(): DateRange {
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
        return new DateRange(start, end);
    }

    static lastMonth(): DateRange {
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
        return new DateRange(start, end);
    }
}
