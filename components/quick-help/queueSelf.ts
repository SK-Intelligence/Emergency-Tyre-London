/** Customer self-removal: fire-and-forget so it survives the tel: navigation. */
export function selfRemove(requestId: string, reason: 'called_us' | 'cancel'): void {
  const url = `/api/queue/${encodeURIComponent(requestId)}/self`;
  const body = JSON.stringify({ reason });
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      if (navigator.sendBeacon(url, blob)) return;
    }
  } catch {
    /* fall through to fetch */
  }
  // Best effort: fetch reports every failure through its promise, so .catch is enough.
  if (typeof fetch !== 'function') return;
  void fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => undefined);
}
