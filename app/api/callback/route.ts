import { handleCallback } from './handler';

export const runtime = 'nodejs';
export const preferredRegion = 'lhr1';
export const dynamic = 'force-dynamic';

// Only POST is exported, so Next answers every other method with 405.
export function POST(req: Request): Promise<Response> {
  return handleCallback(req);
}
