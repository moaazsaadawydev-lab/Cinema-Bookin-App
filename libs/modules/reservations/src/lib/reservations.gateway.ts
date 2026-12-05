import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import {
  SeatBroadcastPayload,
  SOCKET_EVENTS,
  showtimeRoom,
} from '@cinema/contracts';

@WebSocketGateway({
  cors: { origin: '*' },
})
export class ReservationsGateway {
  @WebSocketServer()
  server!: Server;

  @SubscribeMessage(SOCKET_EVENTS.JOIN_SHOWTIME)
  handleJoinShowtime(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { showtimeId: string },
  ): { joined: string } {
    const room = showtimeRoom(payload.showtimeId);
    client.join(room);
    return { joined: room };
  }

  @SubscribeMessage(SOCKET_EVENTS.LEAVE_SHOWTIME)
  handleLeaveShowtime(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { showtimeId: string },
  ): { left: string } {
    const room = showtimeRoom(payload.showtimeId);
    client.leave(room);
    return { left: room };
  }

  emitSeatsHeld(payload: SeatBroadcastPayload): void {
    this.server?.to(showtimeRoom(payload.showtimeId)).emit(SOCKET_EVENTS.SEAT_HELD, payload);
  }
}
