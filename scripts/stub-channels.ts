// Local fake WhatsApp Cloud API + Resend server for e2e / curl / route tests (plan §8).
//   npx tsx scripts/stub-channels.ts            (PORT=4010 by default)
// Point the app at it with WHATSAPP_API_BASE=http://localhost:4010/wa RESEND_API_BASE=http://localhost:4010/resend
// (both ignored on any Vercel deployment (vercelEnv() set)).
// Control:
//   POST /__mode {"mode":"paged"|"email_only"|"fail"|"slow"|"wa_auth","slowMs"?:number}  (or GET /__mode?mode=…)
//   GET  /__deliveries  -> recorded requests   POST /__reset -> clear recordings + mode=paged
// Modes: paged = both accept; email_only = WhatsApp 500, email accepts; fail = both 500;
//        slow = both accept after slowMs (default 3000); wa_auth = WhatsApp 401 (code 190), email accepts.
import { createServer, type IncomingMessage, type Server } from 'node:http';
import { pathToFileURL } from 'node:url';

export type StubMode = 'paged' | 'email_only' | 'fail' | 'slow' | 'wa_auth';
export type Delivery = { channel: 'whatsapp' | 'email'; path: string; body: unknown; at: number };

export type StubServer = {
  url: string;
  port: number;
  server: Server;
  deliveries: Delivery[];
  setMode(mode: StubMode, slowMs?: number): void;
  reset(): void;
  close(): Promise<void>;
};

const MODES: StubMode[] = ['paged', 'email_only', 'fail', 'slow', 'wa_auth'];

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let s = '';
    req.setEncoding('utf8');
    req.on('data', (c) => {
      s += c;
      if (s.length > 1_000_000) req.destroy();
    });
    req.on('end', () => resolve(s));
    req.on('error', reject);
  });
}

export function startStubServer(port = 4010, host = '127.0.0.1'): Promise<StubServer> {
  let mode: StubMode = 'paged';
  let slowMs = 3000;
  const deliveries: Delivery[] = [];

  const server = createServer(async (req, res) => {
    // Parse-only base for the request path; this stub never makes or serves a real http:// URL.
    const url = new URL(req.url ?? '/', 'http://stub'); // NOSONAR(typescript:S5332) localhost test stub
    const send = (status: number, body: unknown) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    const raw = await readBody(req).catch(() => '');
    let body: unknown = null;
    try {
      body = raw ? JSON.parse(raw) : null;
    } catch {
      body = raw;
    }

    if (url.pathname === '/__mode') {
      const m = (req.method === 'GET' ? url.searchParams.get('mode') : (body as { mode?: string })?.mode) as StubMode;
      const ms = req.method === 'GET' ? Number(url.searchParams.get('slowMs')) : Number((body as { slowMs?: number })?.slowMs);
      if (!MODES.includes(m)) return send(400, { error: `mode must be one of ${MODES.join(', ')}` });
      mode = m;
      if (Number.isFinite(ms) && ms > 0) slowMs = ms;
      return send(200, { mode, slowMs });
    }
    if (url.pathname === '/__deliveries') return send(200, { mode, deliveries });
    if (url.pathname === '/__reset') {
      deliveries.length = 0;
      mode = 'paged';
      slowMs = 3000;
      return send(200, { ok: true });
    }

    const isWa = url.pathname.startsWith('/wa/') && url.pathname.endsWith('/messages');
    const isEmail = url.pathname === '/resend/emails';
    if (req.method !== 'POST' || (!isWa && !isEmail)) return send(404, { error: 'not found' });

    if (mode === 'slow') await new Promise((r) => setTimeout(r, slowMs));
    if (res.destroyed || res.socket?.destroyed) return; // caller aborted

    if (isWa) {
      if (mode === 'fail' || mode === 'email_only') return send(500, { error: { code: 131000, message: 'stub failure' } });
      if (mode === 'wa_auth') return send(401, { error: { code: 190, message: 'stub expired token' } });
      deliveries.push({ channel: 'whatsapp', path: url.pathname, body, at: Date.now() });
      return send(200, { messaging_product: 'whatsapp', messages: [{ id: `wamid.stub${deliveries.length}` }] });
    }
    if (mode === 'fail') return send(500, { message: 'stub failure' });
    deliveries.push({ channel: 'email', path: url.pathname, body, at: Date.now() });
    return send(200, { id: `stub-email-${deliveries.length}` });
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      const addr = server.address();
      const p = typeof addr === 'object' && addr ? addr.port : port;
      resolve({
        url: `http://${host}:${p}`,
        port: p,
        server,
        deliveries,
        setMode: (m, ms) => {
          mode = m;
          if (ms) slowMs = ms;
        },
        reset: () => {
          deliveries.length = 0;
          mode = 'paged';
          slowMs = 3000;
        },
        close: () =>
          new Promise<void>((r) => {
            server.closeAllConnections?.();
            server.close(() => r());
          }),
      });
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 4010);
  startStubServer(port, process.env.HOST ?? '127.0.0.1').then(
    (s) => console.log(`stub-channels listening on ${s.url} (WhatsApp ${s.url}/wa, Resend ${s.url}/resend)`),
    (e: unknown) => {
      console.error('stub-channels failed to start:', e);
      process.exit(1);
    },
  );
}
