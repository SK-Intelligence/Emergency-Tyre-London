#!/usr/bin/env node
// Markdown list of failed checks for the "Monthly heartbeat failed" issue (.github/workflows/monthly-heartbeat.yml).
//   node ops/heartbeat-summary.mjs <playwright-json-report> [smoke-test-log]
// Reads Playwright's JSON reporter output and the FAIL lines of ops/smoke-test.sh. Prints nothing when all passed.
import { existsSync, readFileSync } from 'node:fs';

const [reportPath, smokePath] = process.argv.slice(2);
const lines = [];

// First line of an error, plus Playwright's "Expected:"/"Received:" lines when present.
const firstLine = (s) => {
  const ls = (s ?? '').replace(/\u001b\[[0-9;]*m/g, '').split('\n').map((l) => l.trim()).filter(Boolean);
  return [ls[0] ?? '', ...ls.filter((l) => /^(Expected|Received)\b/.test(l)).slice(0, 2)].join(' ');
};

function walk(suite, titles) {
  const here = suite.title ? [...titles, suite.title] : titles;
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests ?? []) {
      if (t.status !== 'unexpected') continue;
      const last = t.results?.[t.results.length - 1];
      const err = firstLine(last?.error?.message ?? last?.errors?.[0]?.message).slice(0, 300);
      lines.push(`- Playwright: ${[...here, spec.title].join(' › ')}${err ? ` — \`${err.replace(/`/g, "'")}\`` : ''}`);
    }
  }
  for (const child of suite.suites ?? []) walk(child, here);
}

if (reportPath && existsSync(reportPath)) {
  try {
    const report = JSON.parse(readFileSync(reportPath, 'utf8'));
    for (const s of report.suites ?? []) walk(s, []);
    for (const e of report.errors ?? []) lines.push(`- Playwright run error: \`${firstLine(e.message).slice(0, 300).replace(/`/g, "'")}\``);
  } catch (e) {
    lines.push(`- Playwright report could not be read: ${e.message}`);
  }
} else if (reportPath) {
  lines.push('- Playwright produced no report (the run did not start or crashed before reporting).');
}

if (smokePath && existsSync(smokePath)) {
  for (const l of readFileSync(smokePath, 'utf8').split('\n')) if (l.startsWith('FAIL')) lines.push(`- Smoke test: \`${l.slice(4).trim().slice(0, 300).replace(/`/g, "'")}\``);
}

if (lines.length) process.stdout.write(`${lines.slice(0, 60).join('\n')}${lines.length > 60 ? `\n- …and ${lines.length - 60} more` : ''}\n`);
