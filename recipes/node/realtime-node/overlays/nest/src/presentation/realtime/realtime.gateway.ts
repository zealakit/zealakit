import { Logger } from "@nestjs/common";
import {
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  WebSocketGateway,
} from "@nestjs/websockets";
import type { IncomingMessage } from "node:http";

@WebSocketGateway({ path: "/ws" })
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RealtimeGateway.name);

  handleConnection(_client: unknown, request?: IncomingMessage): void {
    const authHeader = request?.headers?.authorization;
    this.logger.debug(`WS connected (auth=${authHeader ? "present" : "anonymous"})`);
  }

  handleDisconnect(): void {
    this.logger.debug("WS disconnected");
  }
}
