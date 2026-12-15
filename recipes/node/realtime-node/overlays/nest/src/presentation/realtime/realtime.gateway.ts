import { Logger } from "@nestjs/common";
import {
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  WebSocketGateway,
} from "@nestjs/websockets";
import type { IncomingMessage } from "node:http";

const MAX_WS_PAYLOAD_BYTES = 64 * 1024;

type WsSocketLike = {
  close?: (code?: number, reason?: string) => void;
};

@WebSocketGateway({ path: "/ws", maxPayload: MAX_WS_PAYLOAD_BYTES })
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RealtimeGateway.name);

  handleConnection(client: WsSocketLike, request?: IncomingMessage): void {
    const allowedOrigins = (process.env.CORS_ORIGINS ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const origin = request?.headers?.origin;
    if (origin && allowedOrigins.length > 0 && !allowedOrigins.includes(origin)) {
      this.logger.warn(`Rejected WS connection from disallowed origin '${origin}'`);
      client.close?.(1008, "Origin not allowed");
      return;
    }

    const authHeader = request?.headers?.authorization;
    const token =
      typeof authHeader === "string" && authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : "";
    if (!token) {
      client.close?.(1008, "Authentication required");
      return;
    }
    this.logger.debug("WS connected");
  }

  handleDisconnect(): void {
    this.logger.debug("WS disconnected");
  }
}
