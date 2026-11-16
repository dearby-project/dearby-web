export {
  useMarkAllRead,
  useMarkRead,
  useNotifications,
  useNotificationSettings,
  useUnreadCount,
  useUpdateNotificationSettings,
} from './api/notifications';
export {
  badgeOf,
  splitMessage,
  targetOf,
  type NotificationBadge,
} from './lib/notification';
export type {
  AppNotification,
  NotificationSettings,
  NotificationType,
} from './model/types';
