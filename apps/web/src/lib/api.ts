const API_BASE = import.meta.env.VITE_API_URL ?? '';

/**
 * Typed JSON fetch helper that attaches the stored JWT token when available.
 */
export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('rb_token');
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? `Request failed (${res.status})`);
  }
  return data;
}

/**
 * Opens an SSE connection to receive live order, menu, and reservation events.
 */
export function subscribeToRealtime(
  onEvent: (type: string, payload: unknown) => void,
): () => void {
  const source = new EventSource(`${API_BASE}/api/orders/stream`);
  const types = ['order.created', 'order.updated', 'menu.updated', 'reservation.updated'];

  for (const type of types) {
    source.addEventListener(type, (evt) => {
      try {
        const parsed = JSON.parse((evt as MessageEvent).data) as { payload: unknown };
        onEvent(type, parsed.payload);
      } catch {
        // Ignore malformed SSE payload
      }
    });
  }

  return () => source.close();
}
