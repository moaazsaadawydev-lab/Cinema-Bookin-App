export const RABBITMQ_TOPOLOGY = {
  exchange: 'cinema.events',
  dlx: 'cinema.dlx',
  dlq: 'cinema.dlq',
  routingKeys: {
    notificationDispatch: 'notification.dispatch',
    bookingConfirmed: 'booking.confirmed',
    holdExpired: 'hold.expired',
  },
  queues: {
    notificationsDispatch: 'notifications.dispatch',
    bookingConfirmedTicket: 'booking.confirmed.ticket',
    holdExpired: 'hold.expired',
  },
} as const;
