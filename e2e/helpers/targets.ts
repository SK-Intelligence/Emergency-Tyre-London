import type { Page } from '@playwright/test';

/** Tap-target sweep (plan §2a): every visible a / button / [role=button] / summary under `root` is >= 48x48
 *  and has >= 8px to its neighbours. Returns human-readable violations. */
export function sweepTargets(page: Page, root = 'body', opts: { viewportOnly?: boolean } = { viewportOnly: true }): Promise<string[]> {
  return page.evaluate(
    ({ root, viewportOnly }) => {
      const scope = document.querySelector(root);
      if (!scope) return [`root ${root} not found`];
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const label = (e: Element) => `${e.tagName.toLowerCase()} "${((e as HTMLElement).innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 28)}"`;
      const els = [...scope.querySelectorAll<HTMLElement>('a[href], button, [role=button], summary, input:not([type=hidden]), select, textarea')].filter((e) => {
        const r = e.getBoundingClientRect();
        if (!r.width || !r.height) return false;
        if (viewportOnly && (r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw)) return false;
        if (e.closest('[aria-hidden=true]')) return false;
        if (e.tagName === 'INPUT' && ['radio', 'checkbox'].includes((e as HTMLInputElement).type)) return false; // label is the target
        return e.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true });
      });
      const out: string[] = [];
      if (els.length === 0) return [`no tap targets found under ${root}`];
      const rects = els.map((e) => ({ e, r: e.getBoundingClientRect() }));
      for (const { e, r } of rects) {
        if (r.width < 47.5 || r.height < 47.5) out.push(`${label(e)} is ${Math.round(r.width)}x${Math.round(r.height)}`);
      }
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i], b = rects[j];
          if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
          const dx = Math.max(b.r.left - a.r.right, a.r.left - b.r.right);
          const dy = Math.max(b.r.top - a.r.bottom, a.r.top - b.r.bottom);
          // adjacent = separated on one axis by < 8px while overlapping on the other (or touching diagonally)
          if (dx < 7.5 && dy < 7.5 && !(dx < 0 && dy < 0)) out.push(`${label(a.e)} and ${label(b.e)} are ${Math.round(Math.max(dx, dy))}px apart`);
          else if (dx < 0 && dy < 0) out.push(`${label(a.e)} overlaps ${label(b.e)}`);
        }
      }
      return out;
    },
    { root, viewportOnly: opts.viewportOnly ?? true },
  );
}
