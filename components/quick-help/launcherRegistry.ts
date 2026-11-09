// Pages can mount several QuickHelpLaunchers. Only the first mounted one owns the sheet,
// the #help restore and the controller; the others delegate their click to it.
export type SheetOwner = { open(fallbackHref: string): void };

export function createLauncherRegistry() {
  const owners: SheetOwner[] = [];
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((l) => l());
  return {
    register(o: SheetOwner): () => void {
      owners.push(o);
      notify();
      return () => {
        const i = owners.indexOf(o);
        if (i >= 0) owners.splice(i, 1);
        notify();
      };
    },
    owner: (): SheetOwner | undefined => owners[0],
    subscribe(l: () => void) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

export const launcherRegistry = createLauncherRegistry();
