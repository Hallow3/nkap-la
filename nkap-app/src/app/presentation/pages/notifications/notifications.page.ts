import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButton,
  IonList, IonItem, IonItemSliding, IonItemOptions, IonItemOption,
  IonIcon, IonButtons, IonBackButton,
  ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { notificationsOutline, checkmarkCircleOutline, trashOutline, trashBinOutline } from 'ionicons/icons';
import { NotificationService, NkapNotification } from '@infra/services/notification.service';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [
    CommonModule, IonHeader, IonToolbar, IonTitle, IonContent, IonButton,
    IonList, IonItem, IonItemSliding, IonItemOptions, IonItemOption,
    IonIcon, IonButtons, IonBackButton,
  ],
  template: `
    <ion-header class="ion-no-border">
      <ion-toolbar color="none" style="--background: transparent;">
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/dashboard" style="color: #94a3b8;"></ion-back-button>
        </ion-buttons>
        <ion-title style="color: #fff; font-weight: 700;">Notifications</ion-title>
        @if (notifications.length > 0) {
          <ion-button slot="end" fill="clear" (click)="clearAll()" style="color: #fb7185;">
            <ion-icon name="trash-bin-outline" slot="icon-only"></ion-icon>
          </ion-button>
        }
      </ion-toolbar>
    </ion-header>
    <ion-content [fullscreen]="true" class="notifications-content">
      @if (notifications.length > 0) {
        <ion-list lines="none" class="nkap-list">
          @for (notif of notifications; track notif.id) {
            <ion-item-sliding>
              <ion-item class="nkap-item" [class.unread]="!notif.isRead">
                <div class="notif-card">
                  <div class="notif-icon" [class.warning]="notif.type === 'critical' || notif.type === 'warning'">
                    <ion-icon [name]="notif.type === 'info' ? 'checkmark-circle-outline' : 'notifications-outline'"></ion-icon>
                  </div>
                  <div class="notif-info">
                    <div class="notif-top">
                      <p class="notif-title">{{ notif.title }}</p>
                      <p class="notif-time">{{ notif.createdAt | date:'shortTime' }}</p>
                    </div>
                    <p class="notif-msg">{{ notif.message }}</p>
                  </div>
                </div>
              </ion-item>
              <ion-item-options side="end">
                <ion-item-option color="danger" (click)="deleteNotif(notif.id)">
                  <ion-icon slot="icon-only" name="trash-outline"></ion-icon>
                </ion-item-option>
              </ion-item-options>
            </ion-item-sliding>
          }
        </ion-list>
      } @else {
        <div class="empty-state">
          <p class="empty-icon">🔔</p>
          <p class="empty-title">Tout est calme ici</p>
          <p class="empty-desc">Vos notifications apparaîtront quand il y aura du nouveau.</p>
        </div>
      }
    </ion-content>
  `,
  styles: [`
    .notifications-content { --background: #0f172a; --color: #fff; }
    .nkap-list { background: transparent; padding: 0 20px; }
    .nkap-item {
      --background: transparent; --padding-start: 0; --inner-padding-end: 0; margin-bottom: 12px;
      &.unread .notif-card { border-left: 3px solid #fbbf24; background: rgba(251,191,36,0.05); }
    }
    .notif-card {
      display: flex; gap: 16px; padding: 16px; border-radius: 16px; width: 100%;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);
    }
    .notif-icon {
      width: 40px; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 20px;
      background: rgba(16,185,129,0.1); color: #34d399;
      &.warning { background: rgba(251,191,36,0.1); color: #fbbf24; }
    }
    .notif-info { flex: 1; }
    .notif-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 4px; }
    .notif-title { font-weight: 700; font-size: 14px; color: #fff; }
    .notif-time { font-size: 11px; color: #64748b; }
    .notif-msg { font-size: 13px; color: #94a3b8; line-height: 1.4; }
    .empty-state { text-align: center; padding: 100px 40px; }
    .empty-icon { font-size: 64px; margin-bottom: 16px; }
    .empty-title { font-size: 20px; font-weight: 700; margin-bottom: 8px; }
    .empty-desc { color: #64748b; font-size: 14px; }
  `],
})
export class NotificationsPage {
  private notifService = inject(NotificationService);
  private toastCtrl = inject(ToastController);
  notifications: NkapNotification[] = [];

  constructor() {
    addIcons({ notificationsOutline, checkmarkCircleOutline, trashOutline, trashBinOutline });
  }

  ionViewWillEnter() {
    this.reload();
  }

  deleteNotif(id: number) {
    this.notifService.deleteNotification(id);
    this.reload();
  }

  async clearAll() {
    this.notifService.clearAll();
    this.reload();
    const toast = await this.toastCtrl.create({
      message: '🗑️ Toutes les notifications supprimées',
      duration: 2000, position: 'top', color: 'dark',
    });
    await toast.present();
  }

  private reload() {
    this.notifications = this.notifService.getAll();
    this.notifService.markAllAsRead();
  }
}
