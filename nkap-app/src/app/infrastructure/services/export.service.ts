// === Export Service ===
// Generates Excel/CSV files using SheetJS (xlsx)

import { Injectable } from '@angular/core';
import * as XLSX from 'xlsx';
import { Income } from '@domain/entities/income';
import { Expense } from '@domain/entities/expense';
import { Budget } from '@domain/entities/budget';
import { Category } from '@domain/entities/category';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export type ExportFormat = 'xlsx' | 'csv';

export interface ExportOptions {
    startDate: string;
    endDate: string;
    includeIncomes: boolean;
    includeExpenses: boolean;
    includeBudgets: boolean;
    includeLoans: boolean;
    format: ExportFormat;
}

@Injectable({ providedIn: 'root' })
export class ExportService {

    async exportData(
        options: ExportOptions,
        incomes: Income[],
        expenses: Expense[],
        budgets: Budget[],
        categories: Category[],
    ): Promise<string> {
        const wb = XLSX.utils.book_new();
        const categoryMap = new Map(categories.map(c => [c.id, c.name]));

        // Sheet 1: Entrées
        if (options.includeIncomes) {
            const incomeData = incomes.map(i => ({
                'Date': this.formatDate(i.createdAt),
                'Type': i.type === 'ravitaillement' ? 'Ravitaillement' : 'Emprunt',
                'Montant (FCFA)': i.amount,
                'Origine': i.source,
                'Note': i.note ?? '',
            }));
            const ws = XLSX.utils.json_to_sheet(incomeData);
            this.autoWidth(ws, incomeData);
            XLSX.utils.book_append_sheet(wb, ws, 'Entrées');
        }

        // Sheet 2: Sorties
        if (options.includeExpenses) {
            const expenseData = expenses
                .filter(e => options.includeLoans || e.type !== 'pret')
                .map(e => ({
                    'Date': this.formatDate(e.createdAt),
                    'Type': e.type === 'depense' ? 'Dépense' : 'Prêt',
                    'Montant (FCFA)': e.amount,
                    'Objectif': e.purpose,
                    'Destination': e.destination ?? '',
                    'Budget': e.budgetId ? (categoryMap.get(e.budgetId) ?? '') : '',
                    'Note': e.note ?? '',
                }));
            const ws = XLSX.utils.json_to_sheet(expenseData);
            this.autoWidth(ws, expenseData);
            XLSX.utils.book_append_sheet(wb, ws, 'Sorties');
        }

        // Sheet 3: Résumé Budgets
        if (options.includeBudgets) {
            const budgetData = budgets.map(b => ({
                'Catégorie': categoryMap.get(b.categoryId) ?? 'Inconnu',
                'Budget (FCFA)': b.amount,
                'Dépensé (FCFA)': b.spent,
                'Restant (FCFA)': Math.max(0, b.amount - b.spent),
                'Progression (%)': Math.round((b.spent / b.amount) * 100),
                'Période': `${this.formatDate(b.periodStart)} → ${this.formatDate(b.periodEnd)}`,
                'Récurrent': b.isRecurring ? 'Oui' : 'Non',
            }));
            const ws = XLSX.utils.json_to_sheet(budgetData);
            this.autoWidth(ws, budgetData);
            XLSX.utils.book_append_sheet(wb, ws, 'Budgets');
        }

        // Generate file
        const fileExtension = options.format === 'csv' ? 'csv' : 'xlsx';
        const fileName = `nkap_export_${this.formatDateCompact(options.startDate)}_${this.formatDateCompact(options.endDate)}.${fileExtension}`;

        if (options.format === 'csv') {
            const csvContent = XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]]);
            await Filesystem.writeFile({
                path: fileName,
                data: btoa(csvContent),
                directory: Directory.Cache,
            });
        } else {
            const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
            await Filesystem.writeFile({
                path: fileName,
                data: wbout,
                directory: Directory.Cache,
            });
        }

        // Share the file
        const uri = await Filesystem.getUri({ path: fileName, directory: Directory.Cache });
        await Share.share({ title: fileName, url: uri.uri });

        return fileName;
    }

    private formatDate(iso: string): string {
        const d = new Date(iso);
        return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
    }

    private formatDateCompact(iso: string): string {
        return iso.replace(/-/g, '').slice(0, 8);
    }

    private autoWidth(ws: XLSX.WorkSheet, data: Record<string, unknown>[]): void {
        if (data.length === 0) return;
        const cols = Object.keys(data[0]).map(key => ({
            wch: Math.max(key.length, ...data.map(row => String(row[key] ?? '').length)) + 2,
        }));
        ws['!cols'] = cols;
    }
}
