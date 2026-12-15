import { useEffect, useState } from 'react';
import { Shuffle, CloudOff, Minimize2 } from 'lucide-react';
import { ArtCanvas } from '@/components/ArtCanvas';
import { Clock } from '@/components/Clock';
import { generateGeometry } from '@/lib/artEngine';

const INTERVAL_MS = 5 * 60 * 1000;

function dateToSeed(d: Date): number {
  return Math.floor(d.getTime() / INTERVAL_MS);
}

function seedToDate(seed: number): Date {
  return new Date(seed * INTERVAL_MS);
}

export default function App() {
  const [seed, setSeed] = useState(() => dateToSeed(new Date()));
  const [isCustomSeed, setIsCustomSeed] = useState(false);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [focusMode, setFocusMode] = useState(false);

  // Follow the current 5-minute interval unless the user is viewing a custom (shuffled) seed
  useEffect(() => {
    if (isCustomSeed) return;
    const id = setInterval(() => setSeed(dateToSeed(new Date())), 1000);
    return () => clearInterval(id);
  }, [isCustomSeed]);

  useEffect(() => {
    const goOnline = () => setOffline(false);
    const goOffline = () => setOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  useEffect(() => {
    if (!focusMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocusMode(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusMode]);

  const shuffle = () => {
    setIsCustomSeed(true);
    setSeed(Math.floor(Math.random() * 2_000_000_000));
  };

  const backToNow = () => {
    setIsCustomSeed(false);
    setSeed(dateToSeed(new Date()));
  };

  const label = isCustomSeed
    ? 'Random composition'
    : seedToDate(seed).toLocaleString([], {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-neutral-950 px-6 py-10 text-neutral-100">
      {/* Ambient glow derived from the artwork's own palette */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${generateGeometry(seed).palette.colors[0]}14, transparent 70%)`,
        }}
      />

      {!focusMode && (
        <header className="z-10 flex w-full max-w-4xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-2.5 w-2.5 rounded-full bg-neutral-100" />
            <h1 className="text-sm font-medium tracking-[0.35em] uppercase text-neutral-100">
              Minute Art
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {offline && (
              <span className="flex items-center gap-1.5 rounded-full border border-neutral-800 px-3 py-1 text-[11px] text-neutral-500">
                <CloudOff size={12} /> Offline
              </span>
            )}
            <button
              onClick={() => setFocusMode(true)}
              aria-label="Enter focus mode"
              title="Focus mode"
              className="rounded-full border border-neutral-800 p-2.5 text-neutral-400 transition hover:border-neutral-600 hover:text-white active:scale-95"
            >
              <Minimize2 size={15} />
            </button>
          </div>
        </header>
      )}

      <main className="z-10 flex flex-1 flex-col items-center justify-center gap-8">
        {!focusMode && (
          <p className="max-w-xs text-center text-sm leading-relaxed text-neutral-400">
            {isCustomSeed
              ? 'A one-of-a-kind composition, generated just for you.'
              : 'A new artwork blooms every five minutes. This one exists only now.'}
          </p>
        )}

        <div className="relative">
          <ArtCanvas
            key={seed}
            seed={seed}
            size={focusMode ? 520 : 420}
            animate
            className="rounded-2xl shadow-2xl shadow-black/60 ring-1 ring-neutral-800/80"
          />
        </div>

        <Clock prominent={focusMode} />

        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-neutral-500">
          {label}
        </p>

        {!focusMode && (
          <div className="flex items-center gap-4">
            <button
              onClick={shuffle}
              className="flex items-center gap-2 rounded-full border border-neutral-800 bg-neutral-900/60 px-5 py-2.5 text-sm text-neutral-300 backdrop-blur transition-all duration-200 hover:border-neutral-600 hover:bg-neutral-800 hover:text-white active:scale-95"
            >
              <Shuffle size={17} />
              <span>{isCustomSeed ? 'Shuffle' : 'Surprise me'}</span>
            </button>

            {isCustomSeed && (
              <button
                onClick={backToNow}
                className="text-xs tracking-wide text-neutral-500 underline-offset-4 transition hover:text-neutral-300 hover:underline"
              >
                Return to the present moment
              </button>
            )}
          </div>
        )}
      </main>

      {focusMode && (
        <button
          onClick={() => setFocusMode(false)}
          aria-label="Exit focus mode"
          className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2 rounded-full border border-neutral-800 bg-neutral-900/60 px-4 py-2 text-xs text-neutral-500 backdrop-blur transition hover:border-neutral-600 hover:text-neutral-300"
        >
          Exit focus
        </button>
      )}

      {!focusMode && (
        <footer className="z-10 pb-2 text-[11px] tracking-wide text-neutral-600">
          Made by{' '}
          <a
            href="https://github.com/mossaio"
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-4 transition hover:text-neutral-400 hover:underline"
          >
            mossaio
          </a>
        </footer>
      )}
    </div>
  );
}
