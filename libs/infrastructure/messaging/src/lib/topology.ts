export const RABBITMQ_TOPOLOGY = {
  exchange: 'cinema.events',
  dlx: 'cinema.dlx',
  dlq: 'cinema.dlq',
  queues: {
    bookingConfirmedTicket: 'booking.confirmed.ticket',
    bookingConfirmedNotify: 'booking.confirmed.notify',
    holdExpired: 'hold.expired',
  },
} as const;
