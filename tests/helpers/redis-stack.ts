// Test Redis for queue / idempotency / rate-limit / route tests.
// Uses UPSTASH_TEST_URL + UPSTASH_TEST_TOKEN if set (e.g. SRH from docker-compose.test.yml);
// otherwise spawns a local `redis-server` on a unix socket behind a tiny Upstash-REST shim
// (POST / with a JSON command array; POST /pipeline) so Lua scripts run on real Redis.
// Docker is not available on the build host, so the shim is the default here.
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { connect, type Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const hasRedisServer = (): boolean =>
  !!process.env.UPSTASH_TEST_URL || spawnSync('redis-server', ['--version']).status === 0;

// ---- minimal RESP2 client --------------------------------------------------
type Reply = string | number | null | Reply[] | { error: string };

class Resp {
  private buf = Buffer.alloc(0);
  private queue: Array<(r: Reply) => void> = [];
  constructor(private sock: Socket) {
    sock.on('data', (d) => {
      this.buf = Buffer.concat([this.buf, d]);
      for (;;) {
        const r = this.parse(0);
        if (!r) break;
        this.buf = this.buf.subarray(r.end);
        this.queue.shift()?.(r.value);
      }
    });
  }
  private parse(i: number): { value: Reply; end: number } | null {
    const nl = this.buf.indexOf('\r\n', i);
    if (nl < 0) return null;
    const type = String.fromCharCode(this.buf[i]);
    const line = this.buf.toString('utf8', i + 1, nl);
    switch (type) {
      case '+':
        return { value: line, end: nl + 2 };
      case '-':
        return { value: { error: line }, end: nl + 2 };
      case ':':
        return { value: Number(line), end: nl + 2 };
      case '$': {
        const n = Number(line);
        if (n < 0) return { value: null, end: nl + 2 };
        if (this.buf.length < nl + 2 + n + 2) return null;
        return { value: this.buf.toString('utf8', nl + 2, nl + 2 + n), end: nl + 2 + n + 2 };
      }
      case '*': {
        const n = Number(line);
        if (n < 0) return { value: null, end: nl + 2 };
        const out: Reply[] = [];
        let p = nl + 2;
        for (let k = 0; k < n; k++) {
          const r = this.parse(p);
          if (!r) return null;
          out.push(r.value);
          p = r.end;
        }
        return { value: out, end: p };
      }
      default:
        throw new Error(`bad RESP type ${type}`);
    }
  }
  send(args: unknown[]): Promise<Reply> {
    const parts = args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a)));
    let s = `*${parts.length}\r\n`;
    for (const p of parts) s += `$${Buffer.byteLength(p)}\r\n${p}\r\n`;
    return new Promise((resolve) => {
      this.queue.push(resolve);
      this.sock.write(s);
    });
  }
}

const isErr = (r: Reply): r is { error: string } => !!r && typeof r === 'object' && !Array.isArray(r);

export type RedisStack = {
  url: string;
  token: string;
  /** Run a raw command (test assertions). */
  cmd(...args: string[]): Promise<Reply>;
  flush(): Promise<void>;
  /** Delay every REST response by ms (simulate a slow Upstash). */
  setDelay(ms: number): void;
  /** Make the REST shim answer 500 (simulate an outage). */
  setDown(down: boolean): void;
  stop(): Promise<void>;
};

export async function startRedisStack(httpPort = 0): Promise<RedisStack> {
  const dir = mkdtempSync(join(tmpdir(), 'etl-redis-'));
  const sockPath = join(dir, 'redis.sock');
  const proc: ChildProcess = spawn(
    'redis-server',
    ['--port', '0', '--unixsocket', sockPath, '--save', '', '--appendonly', 'no', '--dir', dir],
    { stdio: 'ignore' },
  );
  let sock: Socket | null = null;
  for (let i = 0; i < 100 && !sock; i++) {
    sock = await new Promise<Socket | null>((resolve) => {
      const s = connect(sockPath);
      s.once('connect', () => resolve(s));
      s.once('error', () => resolve(null));
    });
    if (!sock) await new Promise((r) => setTimeout(r, 50));
  }
  if (!sock) throw new Error('redis-server did not start');
  const resp = new Resp(sock);
  const token = 'test';
  let delay = 0;
  let down = false;

  const server: Server = createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', async () => {
      const reply = (status: number, body: unknown) => {
        if (res.destroyed) return;
        res.writeHead(status, { 'content-type': 'application/json' });
        res.end(JSON.stringify(body));
      };
      if (delay) await new Promise((r) => setTimeout(r, delay));
      if (down) return reply(500, { error: 'shim down' });
      if (req.headers.authorization !== `Bearer ${token}`) return reply(401, { error: 'Unauthorized' });
      let body: unknown;
      try {
        body = JSON.parse(raw);
      } catch {
        return reply(400, { error: 'bad json' });
      }
      const path = (req.url ?? '/').split('?')[0];
      if (path === '/pipeline' || path === '/multi-exec') {
        const out = [];
        for (const c of body as unknown[][]) {
          const r = await resp.send(c);
          out.push(isErr(r) ? { error: r.error } : { result: r });
        }
        return reply(200, out);
      }
      const r = await resp.send(body as unknown[]);
      return isErr(r) ? reply(400, { error: r.error }) : reply(200, { result: r });
    });
  });
  await new Promise<void>((r) => server.listen(httpPort, "127.0.0.1", () => r()));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;

  return {
    url: `http://127.0.0.1:${port}`,
    token,
    cmd: (...args) => resp.send(args),
    flush: async () => {
      await resp.send(['FLUSHALL']);
    },
    setDelay: (ms) => (delay = ms),
    setDown: (d) => (down = d),
    stop: async () => {
      server.closeAllConnections?.();
      await new Promise<void>((r) => server.close(() => r()));
      sock!.destroy();
      proc.kill('SIGTERM');
      await new Promise((r) => setTimeout(r, 50));
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

/** Use an external Upstash-compatible endpoint (SRH) if configured, else the local shim. */
export async function testRedis(): Promise<RedisStack> {
  const url = process.env.UPSTASH_TEST_URL;
  if (!url) return startRedisStack();
  const token = process.env.UPSTASH_TEST_TOKEN ?? 'test';
  const call = async (args: string[]) => {
    const r = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify(args) });
    const j = (await r.json()) as { result?: Reply; error?: string };
    return j.error ? { error: j.error } : (j.result ?? null);
  };
  return {
    url,
    token,
    cmd: (...args) => call(args),
    flush: async () => {
      await call(['FLUSHALL']);
    },
    setDelay: () => {
      throw new Error('setDelay needs the local shim');
    },
    setDown: () => {
      throw new Error('setDown needs the local shim');
    },
    stop: async () => undefined,
  };
}

/** Point the app's Redis env at the stack. */
export function useRedisEnv(s: RedisStack): void {
  process.env.UPSTASH_REDIS_REST_URL = s.url;
  process.env.UPSTASH_REDIS_REST_TOKEN = s.token;
}

export function clearRedisEnv(): void {
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_TOKEN;
}
