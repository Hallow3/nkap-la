// === Notification Service ===
// Wrapper around @capacitor/local-notifications

import { Injectable } from '@angular/core';
import { LocalNotifications } from '@capacitor/local-notifications';

export interface NkapNotification {
    id: number;
    type: 'critical' | 'warning' | 'info';
    title: string;
    message: string;
    isRead: boolean;
    createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {

    private notifications: NkapNotification[] = [];
    private nextId = 1;

    async initialize(): Promise<void> {
        const perm = await LocalNotifications.checkPermissions();
        if (perm.display !== 'granted') {
            await LocalNotifications.requestPermissions();
        }
    }

    async notifyCriticalThreshold(currentAmount: number, threshold: number): Promise<void> {
        const notif = this.addNotification(
            'critical',
            '🚨 Alerte seuil critique !',
            `Votre solde (${currentAmount.toLocaleString('fr-FR')} FCFA) est proche du seuil critique de ${threshold.toLocaleString('fr-FR')} FCFA`
        );

        await LocalNotifications.schedule({
            notifications: [{
                title: notif.title,
                body: notif.message,
                id: notif.id,
                schedule: { at: new Date() },
                sound: undefined,
                smallIcon: 'ic_notification',
            }]
        });
    }

    async notifyBudgetAlert(categoryName: string, spent: number, total: number): Promise<void> {
        const percent = Math.round((spent / total) * 100);
        const notif = this.addNotification(
            'warning',
            `⚠️ Budget ${categoryName} presque épuisé`,
            `Vous avez utilisé ${percent}% de votre budget ${categoryName} (${spent.toLocaleString('fr-FR')} / ${total.toLocaleString('fr-FR')} FCFA)`
        );

        await LocalNotifications.schedule({
            notifications: [{
                title: notif.title,
                body: notif.message,
                id: notif.id,
                schedule: { at: new Date() },
            }]
        });
    }

    async notifyTransactionRecorded(type: 'income' | 'expense', amount: number, label: string): Promise<void> {
        const icon = type === 'income' ? '📥' : '📤';
        const sign = type === 'income' ? '+' : '-';
        const notif = this.addNotification(
            'info',
            `${icon} ${type === 'income' ? 'Entrée' : 'Sortie'} enregistrée`,
            `${sign}${amount.toLocaleString('fr-FR')} FCFA • ${label}`
        );

        try {
            await LocalNotifications.schedule({
                notifications: [{
                    title: notif.title,
                    body: notif.message,
                    id: notif.id,
                    schedule: { at: new Date(Date.now() + 500) },
                }]
            });
        } catch (err) {
            console.warn('[NKAP] Could not schedule transaction notification:', err);
        }
    }

    getAll(): NkapNotification[] {
        return [...this.notifications].sort((a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    }

    getUnreadCount(): number {
        return this.notifications.filter(n => !n.isRead).length;
    }

    markAsRead(id: number): void {
        const notif = this.notifications.find(n => n.id === id);
        if (notif) notif.isRead = true;
    }

    markAllAsRead(): void {
        this.notifications.forEach(n => n.isRead = true);
    }

    deleteNotification(id: number): void {
        this.notifications = this.notifications.filter(n => n.id !== id);
    }

    clearAll(): void {
        this.notifications = [];
    }

    private addNotification(type: NkapNotification['type'], title: string, message: string): NkapNotification {
        const notif: NkapNotification = {
            id: this.nextId++,
            type,
            title,
            message,
            isRead: false,
            createdAt: new Date().toISOString(),
        };
        this.notifications.unshift(notif);
        return notif;
    }
}
