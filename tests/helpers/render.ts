import * as React from 'react';
import { prerenderToNodeStream } from 'react-dom/static';

// Vitest compiles JSX with the classic runtime; give it React without touching vitest.config.ts.
(globalThis as unknown as { React: typeof React }).React = React;

/** Like renderToStaticMarkup but waits for async server components (the Google reviews badge awaits lib/google-reviews.ts). */
export async function renderHtml(el: React.ReactNode): Promise<string> {
  const { prelude } = await prerenderToNodeStream(el);
  const chunks: Buffer[] = [];
  for await (const c of prelude) chunks.push(Buffer.from(c));
  return Buffer.concat(chunks).toString('utf8');
}
