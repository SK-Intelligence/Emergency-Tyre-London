import { describe, expect, it, vi } from 'vitest';
import { createLauncherRegistry } from '@/components/quick-help/launcherRegistry';

describe('launcher registry (single sheet per page)', () => {
  it('the first registered launcher owns the sheet; later ones delegate to it', () => {
    const r = createLauncherRegistry();
    const a = { open: vi.fn() };
    const b = { open: vi.fn() };
    r.register(a);
    r.register(b);
    expect(r.owner()).toBe(a);
    r.owner()!.open('/call-me-back?from=%2F');
    expect(a.open).toHaveBeenCalledTimes(1);
    expect(b.open).not.toHaveBeenCalled();
  });

  it('ownership passes on when the owner unregisters, and subscribers are notified', () => {
    const r = createLauncherRegistry();
    const a = { open: vi.fn() };
    const b = { open: vi.fn() };
    const seen: unknown[] = [];
    r.subscribe(() => seen.push(r.owner()));
    const offA = r.register(a);
    r.register(b);
    offA();
    expect(r.owner()).toBe(b);
    expect(seen).toEqual([a, a, b]);
  });

  it('no owner before any launcher registers', () => {
    expect(createLauncherRegistry().owner()).toBeUndefined();
  });
});
