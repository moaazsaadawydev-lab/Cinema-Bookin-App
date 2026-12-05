import { showtimeRoom, SOCKET_EVENTS } from './reservation.contract';

describe('reservation contract helpers', () => {
  it('builds consistent Socket.IO room names for a showtime', () => {
    expect(showtimeRoom('show-123')).toBe('showtime:show-123');
  });

  it('defines expected real-time seat event names', () => {
    expect(SOCKET_EVENTS.SEAT_HELD).toBe('seat.held');
    expect(SOCKET_EVENTS.SEAT_RELEASED).toBe('seat.released');
    expect(SOCKET_EVENTS.SEAT_CONFIRMED).toBe('seat.confirmed');
  });
});
