import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class NotificationGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(NotificationGateway.name);

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('joinDoctorRoom')
  handleJoinRoom(
    @MessageBody() doctorId: string,
    @ConnectedSocket() client: Socket,
  ) {
    client.join(`doctor_${doctorId}`);
    this.logger.log(`Client ${client.id} joined room: doctor_${doctorId}`);
    return { event: 'joined', room: `doctor_${doctorId}` };
  }

  notifyNewAppointment(doctorId: string, appointment: any) {
    this.server.to(`doctor_${doctorId}`).emit('newAppointment', appointment);
  }

  notifySlotBooked(doctorId: string, date: string, slotTime: string) {
    this.server.emit(`publicSlotUpdate_${doctorId}`, { date, slotTime });
  }

  notifyStatusUpdate(doctorId: string, appointment: any) {
    this.server.to(`doctor_${doctorId}`).emit('statusUpdate', appointment);
  }

  notifyQueueUpdate(doctorId: string, date: string, currentlyServingToken: number) {
    // Both doctor and public booking page might want to know this
    this.server.to(`doctor_${doctorId}`).emit('queueUpdate', { date, currentlyServingToken });
    this.server.emit(`publicQueueUpdate_${doctorId}`, { date, currentlyServingToken });
  }
}