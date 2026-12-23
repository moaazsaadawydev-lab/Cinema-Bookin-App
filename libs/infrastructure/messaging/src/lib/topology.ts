export const RABBITMQ_TOPOLOGY = {
  exchange: 'cinema.events',
  dlx: 'cinema.dlx',
  dlq: 'cinema.dlq',
  retryTtlMs: 5000,
  maxRetries: 3,
  routingKeys: {
    notificationDispatch: 'notification.dispatch',
    bookingConfirmed: 'booking.confirmed',
    holdExpired: 'hold.expired',
  },
  queues: {
    notificationsDispatch: 'notifications.dispatch',
    notificationsDispatchRetry: 'notifications.dispatch.retry',
    bookingConfirmedTicket: 'booking.confirmed.ticket',
    holdExpired: 'hold.expired',
  },
} as const;
