import { OnModuleInit } from '@nestjs/common';
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

@WebSocketGateway({ cors: { origin: true } })
export class AppGateway implements OnModuleInit {
  @WebSocketServer() server: Server;

  onModuleInit() {
    console.log('WebSocket gateway ready');
  }

  emit(event: string, payload: any) {
    this.server.emit(event, payload);
  }
}
