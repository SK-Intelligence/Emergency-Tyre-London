// Placeholder so the foundation builds. Lane A replaces this with the Design 1 homepage.
import { QuickHelpLauncher } from '@/components/quick-help/QuickHelpLauncher';
import { site } from '@/lib/config';

export default function Home() {
  return (
    <main className="mx-auto max-w-xl p-4">
      <h1 className="text-3xl">Flat or blown tyre? We come to you.</h1>
      <p className="mt-3">
        <a href={`tel:${site.phone.e164}`}>{site.phone.display}</a>
      </p>
      <p className="mt-3">
        <QuickHelpLauncher source="/" variant="outline" />
      </p>
    </main>
  );
}
