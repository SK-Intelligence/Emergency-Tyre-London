'use client';
// Server-rendered <a href="/call-me-back"> that, once hydrated, opens the quick-help sheet in place.
// Without JS (or if the sheet chunk fails / is slow) the plain link navigates.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ComponentType, type MouseEvent, type ReactNode } from 'react';
import { teamMessageText } from '@/lib/claims';
import { site } from '@/lib/config';
import { googleDestinations } from '@/lib/google-measurement';
import { chatNeedsReload, setSheetMounted } from '@/lib/measurement-gate';
import { ChatIcon } from './icons';
import { launcherRegistry, type SheetOwner } from './launcherRegistry';
import type { QuickHelpControllerProps } from './QuickHelpController';

export type QuickHelpLauncherProps = {
  /** Page the request starts from, e.g. "/" or "/mobile-tyre-fitting/barnet". */
  source: string;
  variant: 'outline' | 'text';
  className?: string;
  children?: ReactNode;
};

type Controller = ComponentType<QuickHelpControllerProps>;

const HASH = '#help';
const measurementEnabled = googleDestinations(site.analytics).length > 0;
const IMPORT_WAIT_MS = 2000;

/** Google is running on this page: reload it on #help, which opens the chat without Google. */
function reloadForChat() {
  if (location.hash !== HASH) history.pushState({ quickHelp: true }, '', HASH);
  window.location.reload();
}

// The launcher that opened the sheet. The controller unmounts on close (no dialog.close()), so focus is returned by hand.
let trigger: HTMLElement | null = null;

let loading: Promise<Controller> | null = null;
let loaded: Controller | null = null;

function loadController(): Promise<Controller> {
  if (!loading) {
    loading = import('./QuickHelpController').then(
      (m) => (loaded = m.default),
      (e) => {
        loading = null; // allow a later retry
        throw e;
      },
    );
  }
  return loading;
}

export function QuickHelpLauncher({ source, variant, className, children }: QuickHelpLauncherProps) {
  const href = `/call-me-back?from=${encodeURIComponent(source)}`;
  const [Ctrl, setCtrl] = useState<Controller | null>(() => loaded);
  const [open, setOpen] = useState(false);
  // The reload takes 1-2 s on a phone connection: say at once that the tap worked.
  const [reloading, setReloading] = useState(false);
  useEffect(() => {
    if (!reloading) return;
    const id = setTimeout(() => setReloading(false), 10_000); // the reload was stopped: show the normal button again
    return () => clearTimeout(id);
  }, [reloading]);

  // Prefetch the sheet chunk when the browser is idle (2 s fallback).
  useEffect(() => {
    if (chatNeedsReload()) return;
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number })
      .requestIdleCallback;
    const cancel = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
    const hasIdle = typeof idle === 'function';
    let id: number;
    if (hasIdle) id = idle(() => void loadController().catch(() => undefined), { timeout: 2000 });
    else id = window.setTimeout(() => void loadController().catch(() => undefined), 2000);
    return () => (hasIdle && cancel ? cancel(id) : clearTimeout(id));
  }, []);

  const prefetch = useCallback(() => { if (!chatNeedsReload()) void loadController().catch(() => undefined); }, []);

  const openSheet = (fallbackHref: string) => {
    if (chatNeedsReload()) { reloadForChat(); return; }
    const show = (C: Controller) => {
      if (chatNeedsReload()) { reloadForChat(); return; }
      setCtrl(() => C);
      history.pushState({ quickHelp: true }, '', HASH);
      setOpen(true);
    };
    if (loaded) return show(loaded);
    const timeout = new Promise<'slow'>((r) => setTimeout(() => r('slow'), IMPORT_WAIT_MS));
    Promise.race([loadController(), timeout])
      .then((r) => (r === 'slow' ? window.location.assign(fallbackHref) : show(r)))
      .catch(() => window.location.assign(fallbackHref));
  };
  const openRef = useRef(openSheet);
  openRef.current = openSheet;

  // Single instance per page: the first mounted launcher owns the sheet.
  const [self] = useState<SheetOwner>(() => ({ open: (h) => openRef.current(h) }));
  useEffect(() => launcherRegistry.register(self), [self]);
  const isOwner = useSyncExternalStore(
    launcherRegistry.subscribe,
    () => launcherRegistry.owner() === self,
    () => false,
  );

  // Owner only: Back closes the sheet; a reload on #help re-opens it (stored session restored, never resubmitted).
  useEffect(() => {
    if (!isOwner) return;
    // Consent can change while the sheet is closed: re-check before any path remounts the private fields.
    const onPop = () => {
      const wantOpen = history.state?.quickHelp === true;
      if (wantOpen && chatNeedsReload()) { window.location.reload(); return; }
      setOpen(wantOpen);
    };
    window.addEventListener('popstate', onPop);
    let cancelled = false;
    if (location.hash === HASH) {
      loadController()
        .then((C) => {
          if (cancelled) return;
          // Google never starts on a #help page; if it somehow did, use the form page rather than reload in a loop.
          if (chatNeedsReload()) { window.location.replace(href); return; }
          setCtrl(() => C);
          history.replaceState({ quickHelp: true }, '', location.href);
          setOpen(true);
        })
        .catch(() => { if (!cancelled) window.location.replace(href); });
    }
    return () => {
      cancelled = true;
      window.removeEventListener('popstate', onPop);
    };
  }, [isOwner, source, href]);

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    // Let the browser handle new-tab / download style clicks.
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const owner = launcherRegistry.owner();
    if (!owner) return; // not registered yet: plain link navigation
    e.preventDefault();
    trigger = e.currentTarget;
    if (chatNeedsReload()) setReloading(true);
    owner.open(href);
  };

  // While measurement is enabled the sheet exists only while open, and Google stays off until it is gone.
  useEffect(() => {
    if (!measurementEnabled || !open) return;
    setSheetMounted(true);
    return () => {
      setSheetMounted(false);
      // Opened by the #help reload: the tapped link is not known, so use the first one, without moving the page.
      const target = trigger ?? document.querySelector<HTMLElement>('a[data-quick-help-variant]');
      const known = trigger !== null;
      trigger = null;
      if (target?.isConnected) queueMicrotask(() => target.focus({ preventScroll: !known }));
    };
  }, [open]);

  const close = useCallback(() => {
    if (history.state?.quickHelp === true) history.back();
    else setOpen(false);
  }, []);

  return (
    <>
      <a
        href={href}
        data-quick-help-variant={variant}
        className={className}
        onClick={onClick}
        onPointerDown={prefetch}
        onFocus={prefetch}
      >
        {reloading ? <span role="status">Opening chat…</span> : children ?? (
          <>
            <ChatIcon size={20} className="mr-2.5 shrink-0" />
            {teamMessageText('label')}
          </>
        )}
      </a>
      {isOwner && Ctrl && (open || !measurementEnabled) ? <Ctrl open={open} onClose={close} source={source} /> : null}
    </>
  );
}
