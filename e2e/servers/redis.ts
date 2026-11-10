// Redis for e2e: local redis-server behind the Upstash-REST shim on :8079 (Docker is unavailable on this host),
// plus a tiny control API on :8078 so specs can flush / simulate an outage.
//   POST /flush   FLUSHALL            POST /down  shim answers 500   POST /up  back to normal
//   POST /cmd     body: ["ZCARD","q:open"]  -> {result}            GET /health
import { createServer } from 'node:http';
import { startRedisStack } from '../../tests/helpers/redis-stack';
import { REDIS_CTRL_PORT, REDIS_REST_PORT } from '../fixtures/env';

async function main() {
const stack = await startRedisStack(REDIS_REST_PORT);

const ctrl = createServer((req, res) => {
  let raw = '';
  req.on('data', (c) => (raw += c));
  req.on('end', async () => {
    const out = (status: number, body: unknown) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    try {
      switch (req.url) {
        case '/health':
          return out(200, { ok: true });
        case '/flush':
          await stack.flush();
          return out(200, { ok: true });
        case '/down':
          stack.setDown(true);
          return out(200, { ok: true, down: true });
        case '/up':
          stack.setDown(false);
          return out(200, { ok: true, down: false });
        case '/cmd': {
          const args = JSON.parse(raw) as string[];
          return out(200, { result: await stack.cmd(...args) });
        }
        default:
          return out(404, { error: 'not found' });
      }
    } catch (e) {
      return out(500, { error: String(e) });
    }
  });
});
ctrl.listen(REDIS_CTRL_PORT, '127.0.0.1', () => console.log(`redis shim :${REDIS_REST_PORT}, control :${REDIS_CTRL_PORT}`));

const stop = async () => {
  ctrl.close();
  await stack.stop();
  process.exit(0);
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
