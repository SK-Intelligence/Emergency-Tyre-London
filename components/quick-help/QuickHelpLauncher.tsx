'use client';
// Server-rendered <a href="/call-me-back"> that, once hydrated, opens the quick-help sheet in place.
// Without JS (or if the sheet chunk fails / is slow) the plain link navigates.
import { useCallback, useEffect, useState, type ComponentType, type MouseEvent, type ReactNode } from 'react';
import { ChatIcon } from './icons';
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
const IMPORT_WAIT_MS = 2000;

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

  // Prefetch the sheet chunk when the browser is idle (2 s fallback).
  useEffect(() => {
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number })
      .requestIdleCallback;
    const cancel = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
    const hasIdle = typeof idle === 'function';
    let id: number;
    if (hasIdle) id = idle(() => void loadController().catch(() => undefined), { timeout: 2000 });
    else id = window.setTimeout(() => void loadController().catch(() => undefined), 2000);
    return () => (hasIdle && cancel ? cancel(id) : clearTimeout(id));
  }, []);

  // Back button closes the sheet; a reload on #help re-opens it (stored session is restored, never resubmitted).
  useEffect(() => {
    const onPop = () => setOpen(history.state?.quickHelp === true);
    window.addEventListener('popstate', onPop);
    if (location.hash === HASH) {
      loadController()
        .then((C) => {
          setCtrl(() => C);
          history.replaceState({ quickHelp: true }, '', location.href);
          setOpen(true);
        })
        .catch(() => undefined);
    }
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const prefetch = useCallback(() => void loadController().catch(() => undefined), []);

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    // Let the browser handle new-tab / download style clicks.
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const show = (C: Controller) => {
      setCtrl(() => C);
      history.pushState({ quickHelp: true }, '', HASH);
      setOpen(true);
    };
    if (loaded) return show(loaded);
    const timeout = new Promise<'slow'>((r) => setTimeout(() => r('slow'), IMPORT_WAIT_MS));
    Promise.race([loadController(), timeout])
      .then((r) => (r === 'slow' ? window.location.assign(href) : show(r)))
      .catch(() => window.location.assign(href));
  };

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
        {children ?? (
          <>
            <ChatIcon size={20} className="mr-2.5 shrink-0" />
            Can&apos;t talk? We&apos;ll call you
          </>
        )}
      </a>
      {Ctrl ? <Ctrl open={open} onClose={close} source={source} /> : null}
    </>
  );
}
