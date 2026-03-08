// === Drizzle ORM Schema ===
// Defines all database tables for the NKAP app

import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

// Settings (Balance)
export const settings = sqliteTable('settings', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userName: text('user_name').default(''),
    initialAmount: real('initial_amount').notNull(),
    currentAmount: real('current_amount').notNull(),
    criticalThreshold: real('critical_threshold').notNull(),
    currency: text('currency').notNull().default('XAF'),
    createdAt: text('created_at').notNull().default(''),
    updatedAt: text('updated_at').notNull().default(''),
});

// Categories
export const categories = sqliteTable('categories', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull().unique(),
    icon: text('icon').notNull(),
    color: text('color').notNull(),
});

// Budgets
export const budgets = sqliteTable('budgets', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    categoryId: integer('category_id').notNull().references(() => categories.id),
    amount: real('amount').notNull(),
    spent: real('spent').notNull().default(0),
    periodStart: text('period_start').notNull(),
    periodEnd: text('period_end').notNull(),
    isRecurring: integer('is_recurring', { mode: 'boolean' }).notNull().default(false),
    frequency: text('frequency'), // 'monthly' | 'weekly' | 'yearly' | null
    createdAt: text('created_at').notNull().default(''),
});

// Incomes (Entrées)
export const incomes = sqliteTable('incomes', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    type: text('type').notNull(), // 'ravitaillement' | 'emprunt'
    amount: real('amount').notNull(),
    source: text('source').notNull(),
    note: text('note'),
    createdAt: text('created_at').notNull().default(''),
});

// Expenses (Sorties)
export const expenses = sqliteTable('expenses', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    type: text('type').notNull(), // 'depense' | 'pret'
    amount: real('amount').notNull(),
    purpose: text('purpose').notNull(),
    budgetId: integer('budget_id').references(() => budgets.id),
    destination: text('destination'),
    note: text('note'),
    createdAt: text('created_at').notNull().default(''),
});
