import { useEffect, useRef } from 'react';

export function useSSE(
  addToast: (msg: string, status?: string) => void,
  onNotification: () => void
) {
  const sseRef = useRef<EventSource | null>(null);

  useEffect(() => {
    connectSSE();
    return () => {
      if (sseRef.current) {
        sseRef.current.close();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const connectSSE = () => {
    if (sseRef.current) {
      sseRef.current.close();
    }

    const API_BASE = 'http://localhost:8080/api';
    const eventSource = new EventSource(`${API_BASE}/notifications/stream`);
    sseRef.current = eventSource;

    eventSource.onmessage = (e) => {
      if (e.data === 'connected') {
        console.log('Real-time Alert Stream established.');
      }
    };

    eventSource.addEventListener('notification', (event: any) => {
      try {
        const payload = JSON.parse(event.data);
        addToast(payload.message, 'warning');
        onNotification();
      } catch (err) {
        console.error('Error reading SSE notification payload', err);
      }
    });

    eventSource.onerror = (err) => {
      console.warn('SSE connection error. Retrying in 10s...', err);
      eventSource.close();
      setTimeout(connectSSE, 10000); // Wait and reconnect
    };
  };
}
