// Report main-content depth from the built site; section and uniqueness checks remain the gates.
import { existsSync, readFileSync, readdirSync, statSync, appendFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = '.next/server/app';
if (!existsSync(root)) throw new Error('Build the site before reporting word counts');
const targets = new Map([['/', 1000], ['/services', 400], ['/mobile-tyre-fitting', 400], ['/contact', 300], ['/services/24-7-emergency-tyre-fitting', 700]]);
const rows = [];
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const file = join(dir, name);
    if (statSync(file).isDirectory()) { walk(file); continue; }
    if (!file.endsWith('.html')) continue;
    const html = readFileSync(file, 'utf8');
    const main = /<main\b[^>]*>([\s\S]*?)<\/main>/.exec(html)?.[1];
    if (!main) continue;
    const text = main.replace(/<script\b[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&(?:#x?[a-f0-9]+|[a-z]+);/gi, ' ');
    const path = '/' + relative(root, file).replace(/\\/g, '/').replace(/\.html$/, '').replace(/^index$/, '');
    const count = text.trim().split(/\s+/).filter(Boolean).length;
    const target = targets.get(path);
    rows.push([path, count, target ?? '—', target && count < target ? 'Below editorial target; review useful sections' : '']);
  }
}
walk(root);
rows.sort((a, b) => a[0].localeCompare(b[0]));
const report = ['## Main-content word counts', '', 'Editorial targets are a review aid, not a minimum or a ranking promise.', '', '| Page | Words | Target | Note |', '|---|---:|---:|---|', ...rows.map((r) => '| ' + r.join(' | ') + ' |'), ''].join('\n');
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
