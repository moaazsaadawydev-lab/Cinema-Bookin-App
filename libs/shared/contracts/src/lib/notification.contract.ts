export enum NotificationChannel {
  EMAIL = 'EMAIL',
  IN_APP = 'IN_APP',
}

export enum NotificationType {
  EMAIL_VERIFICATION = 'EMAIL_VERIFICATION',
  PASSWORD_RESET = 'PASSWORD_RESET',
  SECURITY_ALERT = 'SECURITY_ALERT',
  BOOKING_CONFIRMED = 'BOOKING_CONFIRMED',
  SEAT_HOLD_EXPIRING = 'SEAT_HOLD_EXPIRING',
}

export const NOTIFICATION_CHANNELS_BY_TYPE: Record<
  NotificationType,
  readonly NotificationChannel[]
> = {
  [NotificationType.EMAIL_VERIFICATION]: [NotificationChannel.EMAIL],
  [NotificationType.PASSWORD_RESET]: [NotificationChannel.EMAIL],
  [NotificationType.SECURITY_ALERT]: [NotificationChannel.EMAIL, NotificationChannel.IN_APP],
  [NotificationType.BOOKING_CONFIRMED]: [NotificationChannel.EMAIL, NotificationChannel.IN_APP],
  [NotificationType.SEAT_HOLD_EXPIRING]: [NotificationChannel.IN_APP],
};

export interface SendNotificationPayload {
  type: NotificationType;
  userId?: string;
  email?: string;
  subject?: string;
  data: Record<string, string | number | boolean>;
}

export interface InAppNotificationEvent {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data: Record<string, string | number | boolean>;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export type NotificationDto = InAppNotificationEvent;

export interface NotificationListResponse {
  items: NotificationDto[];
  unreadCount: number;
}

export const NOTIFICATION_SOCKET_EVENTS = {
  JOIN_USER_NOTIFICATIONS: 'join:user-notifications',
  LEAVE_USER_NOTIFICATIONS: 'leave:user-notifications',
  NOTIFICATION_NEW: 'notification.new',
} as const;

export function userNotificationRoom(userId: string): string {
  return `user:${userId}:notifications`;
}
