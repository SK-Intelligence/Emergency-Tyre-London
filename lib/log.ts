// Structured one-line JSON logs. Callers pass only allowed fields (plan §5 Lane C logging):
// request id, mode, channel/queue/idempotency outcomes, problem, masked phone, coarse location.
// Never IP, full phone, lat/lng, location text or signatures.

export type LogFields = Record<string, string | number | boolean | null | undefined>;

export function log(evt: string, fields: LogFields = {}): void {
  console.log(JSON.stringify({ evt, ...fields }));
}

export function logError(evt: string, fields: LogFields = {}): void {
  console.error(JSON.stringify({ evt, ...fields }));
}

/** Short error label for logs (no messages that might echo payloads). */
export function errName(e: unknown): string {
  if (e instanceof Error) return e.name || 'Error';
  return typeof e;
}
