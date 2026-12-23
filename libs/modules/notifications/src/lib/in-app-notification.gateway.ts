import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { RedisSocketEmitterService } from '@cinema/cache';
import {
  InAppNotificationEvent,
  NOTIFICATION_SOCKET_EVENTS,
  userNotificationRoom,
} from '@cinema/contracts';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: { origin: '*' },
})
export class InAppNotificationGateway {
  @WebSocketServer()
  server!: Server;

  constructor(private readonly redisEmitter: RedisSocketEmitterService) {}

  @SubscribeMessage(NOTIFICATION_SOCKET_EVENTS.JOIN_USER_NOTIFICATIONS)
  handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { userId: string },
  ): { joined: string } {
    const room = userNotificationRoom(payload.userId);
    client.join(room);
    return { joined: room };
  }

  @SubscribeMessage(NOTIFICATION_SOCKET_EVENTS.LEAVE_USER_NOTIFICATIONS)
  handleLeave(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { userId: string },
  ): { left: string } {
    const room = userNotificationRoom(payload.userId);
    client.leave(room);
    return { left: room };
  }

  emitToUser(userId: string, event: InAppNotificationEvent): void {
    const room = userNotificationRoom(userId);
    const emittedViaRedis = this.redisEmitter.emitToRoom(
      room,
      NOTIFICATION_SOCKET_EVENTS.NOTIFICATION_NEW,
      event,
    );
    if (!emittedViaRedis) {
      this.server?.to(room).emit(NOTIFICATION_SOCKET_EVENTS.NOTIFICATION_NEW, event);
    }
  }
}
