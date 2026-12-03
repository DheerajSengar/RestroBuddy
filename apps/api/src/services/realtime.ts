import type { Response } from 'express';

export interface RealtimeEvent {
  type: 'order.created' | 'order.updated' | 'menu.updated' | 'reservation.updated';
  payload: unknown;
  timestamp: string;
}

const clients = new Set<Response>();

/**
 * Registers an Express SSE response stream and removes it on disconnect.
 */
export function addSseClient(res: Response): void {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
  clients.add(res);

  res.on('close', () => {
    clients.delete(res);
  });
}

/**
 * Broadcasts a typed event to all connected SSE listeners (Customer tracker & KDS).
 */
export function broadcastEvent(type: RealtimeEvent['type'], payload: unknown): void {
  const event: RealtimeEvent = {
    type,
    payload,
    timestamp: new Date().toISOString(),
  };
  const serialized = `event: ${type}\ndata: ${JSON.stringify(event)}\n\n`;
  for (const client of clients) {
    client.write(serialized);
  }
}
