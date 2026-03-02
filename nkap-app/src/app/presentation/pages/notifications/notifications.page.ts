import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
    IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon,
    IonBackButton, IonButtons,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { chevronBackOutline, checkmarkCircle } from 'ionicons/icons';
import { NotificationService, NkapNotification } from '@infra/services/notification.service';

@Component({
    selector: 'app-notifications',
    standalone: true,
    imports: [CommonModule, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, IonBackButton, IonButtons],
    template: `
    <ion-header class="ion-no-border">
      <ion-toolbar color="none" style="--background: transparent;">
        <ion-buttons slot="start"><ion-back-button defaultHref="/dashboard" style="color: #94a3b8;"></ion-back-button></ion-buttons>
        <ion-title style="color: #fff; font-weight: 700;">Notifications</ion-title>
        <ion-button slot="end" fill="clear" (click)="markAllRead()" style="--color: #4ade80; font-size: 12px;">
          <ion-icon name="checkmark-circle" slot="start"></ion-icon> Tout lire
        </ion-button>
      </ion-toolbar>
    </ion-header>
    <ion-content [fullscreen]="true" class="notif-content">
      @for (notif of notifications; track notif.id) {
        <div class="notif-card" [class.unread]="!notif.isRead" [class.critical]="notif.type === 'critical'" [class.warning]="notif.type === 'warning'" (click)="markRead(notif.id)">
          <div class="notif-dot" [class.critical]="notif.type === 'critical'" [class.warning]="notif.type === 'warning'" [class.info]="notif.type === 'info'"></div>
          <div class="notif-body">
            <p class="notif-title">{{ notif.title }}</p>
            <p class="notif-msg">{{ notif.message }}</p>
            <p class="notif-time">{{ formatTime(notif.createdAt) }}</p>
          </div>
        </div>
      }
      @if (notifications.length === 0) {
        <div class="empty-state">
          <p class="empty-icon">🔔</p>
          <p class="empty-title">Pas de notifications</p>
          <p class="empty-desc">Vous serez alerté en cas d'événement important</p>
        </div>
      }
    </ion-content>
  `,
    styles: [`
    .notif-content { --background: #0f172a; --color: #fff; }
    .notif-card {
      display: flex; gap: 12px; padding: 16px 20px; border-bottom: 1px solid rgba(255,255,255,0.05);
      transition: all 0.2s; cursor: pointer;
      &.unread { background: rgba(255,255,255,0.03); }
      &.critical { border-left: 3px solid #ef4444; }
      &.warning { border-left: 3px solid #f59e0b; }
    }
    .notif-dot {
      width: 8px; height: 8px; border-radius: 50%; margin-top: 6px; flex-shrink: 0;
      &.critical { background: #ef4444; box-shadow: 0 0 8px rgba(239,68,68,0.5); }
      &.warning { background: #f59e0b; box-shadow: 0 0 8px rgba(245,158,11,0.5); }
      &.info { background: #64748b; }
    }
    .notif-title { font-weight: 600; font-size: 14px; margin-bottom: 4px; }
    .notif-msg { color: #94a3b8; font-size: 12px; line-height: 1.4; }
    .notif-time { color: #475569; font-size: 10px; margin-top: 6px; }
    .empty-state { text-align: center; padding: 80px 40px; }
    .empty-icon { font-size: 64px; margin-bottom: 16px; }
    .empty-title { font-size: 20px; font-weight: 700; margin-bottom: 8px; }
    .empty-desc { color: #64748b; font-size: 14px; }
  `],
})
export class NotificationsPage {
    private notifService = inject(NotificationService);

    constructor() { addIcons({ chevronBackOutline, checkmarkCircle }); }

    get notifications(): NkapNotification[] { return this.notifService.getAll(); }

    markRead(id: number) { this.notifService.markAsRead(id); }
    markAllRead() { this.notifService.markAllAsRead(); }

    formatTime(iso: string): string {
        const d = new Date(iso);
        const now = new Date();
        const diff = now.getTime() - d.getTime();
        if (diff < 60000) return 'À l\'instant';
        if (diff < 3600000) return `Il y a ${Math.floor(diff / 60000)} min`;
        if (diff < 86400000) return `Il y a ${Math.floor(diff / 3600000)}h`;
        return d.toLocaleDateString('fr-FR');
    }
}
