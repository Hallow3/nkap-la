// === Repository Interface: Transaction ===
import { Income, CreateIncomeDTO } from '../entities/income';
import { Expense, CreateExpenseDTO } from '../entities/expense';
import { TransactionFilter } from '../entities/transaction';

export interface ITransactionRepository {
    // Incomes
    findAllIncomes(): Promise<Income[]>;
    createIncome(dto: CreateIncomeDTO): Promise<Income>;
    deleteIncome(id: number): Promise<void>;

    // Expenses
    findAllExpenses(): Promise<Expense[]>;
    createExpense(dto: CreateExpenseDTO): Promise<Expense>;
    deleteExpense(id: number): Promise<void>;

    // Combined queries
    findByDateRange(startDate: string, endDate: string): Promise<{ incomes: Income[]; expenses: Expense[] }>;
    findFiltered(filter: TransactionFilter): Promise<{ incomes: Income[]; expenses: Expense[] }>;
}
