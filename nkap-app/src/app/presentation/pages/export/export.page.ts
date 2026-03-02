import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
    IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon,
    IonBackButton, IonButtons, IonToggle, IonSpinner,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { chevronBackOutline, downloadOutline } from 'ionicons/icons';
import { ExportDataUseCase } from '@app/use-cases';
import { ExportFormat } from '@infra/services/export.service';

@Component({
    selector: 'app-export',
    standalone: true,
    imports: [CommonModule, FormsModule, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, IonBackButton, IonButtons, IonToggle, IonSpinner],
    template: `
    <ion-header class="ion-no-border">
      <ion-toolbar color="none" style="--background: transparent;">
        <ion-buttons slot="start"><ion-back-button defaultHref="/history" style="color: #94a3b8;"></ion-back-button></ion-buttons>
        <ion-title style="color: #fff; font-weight: 700;">Export</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content [fullscreen]="true" class="export-content">
      <div class="export-icon">📁</div>

      <div class="form-section">
        <label class="field-label">PÉRIODE</label>
        <div class="period-row">
          @for (p of periods; track p.value) {
            <button class="period-btn" [class.active]="selectedPeriod === p.value" (click)="selectPeriod(p.value)">{{ p.label }}</button>
          }
        </div>
        <div class="date-row">
          <div class="date-field"><p class="date-label">Du</p><input type="date" [(ngModel)]="startDate" class="nkap-input small"></div>
          <div class="date-field"><p class="date-label">Au</p><input type="date" [(ngModel)]="endDate" class="nkap-input small"></div>
        </div>
      </div>

      <div class="form-section">
        <label class="field-label">DONNÉES À INCLURE</label>
        <div class="toggle-list">
          <div class="toggle-item"><span>📥 Entrées</span><ion-toggle [(ngModel)]="includeIncomes" color="success"></ion-toggle></div>
          <div class="toggle-item"><span>📤 Sorties</span><ion-toggle [(ngModel)]="includeExpenses" color="success"></ion-toggle></div>
          <div class="toggle-item"><span>📊 Résumé Budgets</span><ion-toggle [(ngModel)]="includeBudgets" color="success"></ion-toggle></div>
          <div class="toggle-item"><span>🤲 Prêts / Emprunts</span><ion-toggle [(ngModel)]="includeLoans" color="success"></ion-toggle></div>
        </div>
      </div>

      <div class="form-section">
        <label class="field-label">FORMAT</label>
        <div class="format-row">
          <button class="format-btn" [class.active]="format === 'xlsx'" (click)="format = 'xlsx'">📗 XLSX</button>
          <button class="format-btn" [class.active]="format === 'csv'" (click)="format = 'csv'">📄 CSV</button>
        </div>
      </div>

      <div class="form-actions">
        <ion-button expand="block" shape="round" color="success" (click)="doExport()" [disabled]="exporting" class="save-btn">
          @if (exporting) { <ion-spinner name="crescent"></ion-spinner> }
          @else { <ion-icon name="download-outline" slot="start"></ion-icon> Exporter }
        </ion-button>
      </div>
    </ion-content>
  `,
    styles: [`
    .export-content { --background: #0f172a; --color: #fff; }
    .export-icon { text-align: center; font-size: 56px; margin: 16px 0 24px; }
    .form-section { padding: 0 20px; margin-bottom: 24px; }
    .field-label { display: block; font-size: 11px; font-weight: 600; color: #64748b; letter-spacing: 1px; margin-bottom: 12px; }
    .period-row { display: flex; gap: 8px; margin-bottom: 12px; }
    .period-btn {
      flex: 1; padding: 10px; border-radius: 12px; font-size: 12px; font-weight: 500; cursor: pointer; text-align: center;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); color: #94a3b8;
      &.active { background: rgba(74,222,128,0.15); border-color: rgba(74,222,128,0.3); color: #4ade80; font-weight: 600; }
    }
    .date-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .date-field { .date-label { font-size: 12px; color: #64748b; margin-bottom: 6px; } }
    .nkap-input {
      width: 100%; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
      border-radius: 16px; padding: 14px 16px; font-size: 14px; font-weight: 500; color: #fff; outline: none; box-sizing: border-box;
      &:focus { border-color: #4ade80; }
    }
    input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(1); }
    .toggle-list { border-radius: 16px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); overflow: hidden; }
    .toggle-item { display: flex; justify-content: space-between; align-items: center; padding: 14px 16px; border-bottom: 1px solid rgba(255,255,255,0.05); font-size: 14px; &:last-child { border: none; } }
    .format-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .format-btn {
      padding: 16px; border-radius: 16px; font-size: 16px; font-weight: 600; cursor: pointer; text-align: center;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); color: #94a3b8;
      &.active { background: rgba(74,222,128,0.15); border-color: rgba(74,222,128,0.3); color: #4ade80; }
    }
    .form-actions { padding: 0 20px 32px; margin-top: 32px; }
    .save-btn { --border-radius: 16px; height: 56px; font-size: 18px; font-weight: 700;
      --background: linear-gradient(135deg, #22c55e, #16a34a); --box-shadow: 0 8px 24px rgba(34,197,94,0.3);
    }
  `],
})
export class ExportPage {
    private exportUseCase = inject(ExportDataUseCase);

    startDate = '';
    endDate = '';
    includeIncomes = true;
    includeExpenses = true;
    includeBudgets = true;
    includeLoans = false;
    format: ExportFormat = 'xlsx';
    exporting = false;
    selectedPeriod = 'month';

    periods = [
        { label: 'Ce mois', value: 'month' },
        { label: '3 mois', value: '3months' },
        { label: 'Cette année', value: 'year' },
    ];

    constructor() {
        addIcons({ chevronBackOutline, downloadOutline });
        this.selectPeriod('month');
    }

    selectPeriod(period: string) {
        this.selectedPeriod = period;
        const now = new Date();
        this.endDate = now.toISOString().split('T')[0];
        if (period === 'month') {
            this.startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
        } else if (period === '3months') {
            this.startDate = new Date(now.getFullYear(), now.getMonth() - 2, 1).toISOString().split('T')[0];
        } else {
            this.startDate = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
        }
    }

    async doExport() {
        this.exporting = true;
        try {
            await this.exportUseCase.execute({
                startDate: this.startDate, endDate: this.endDate,
                includeIncomes: this.includeIncomes, includeExpenses: this.includeExpenses,
                includeBudgets: this.includeBudgets, includeLoans: this.includeLoans,
                format: this.format,
            });
        } catch (e) {
            console.error('Export error:', e);
        }
        this.exporting = false;
    }
}
