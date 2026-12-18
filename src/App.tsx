import { useEffect, useMemo, useState } from 'react';
import { Shuffle, CloudOff, Maximize2 } from 'lucide-react';
import { ArtCanvas } from '@/components/ArtCanvas';
import { Clock } from '@/components/Clock';
import { generateGeometry } from '@/lib/artEngine';

const INTERVAL_MS = 5 * 60 * 1000;
const IDLE_MS = 3000; // focus mode: hide cursor + button after this much inactivity
const LOCALE = 'en-GB'; // language of the date line (change to 'fr-FR' for French)

function dateToSeed(d: Date): number {
  return Math.floor(d.getTime() / INTERVAL_MS);
}

function seedToDate(seed: number): Date {
  return new Date(seed * INTERVAL_MS);
}

function requestFullscreen() {
  try {
    void document.documentElement.requestFullscreen().catch(() => {});
  } catch {
    /* not supported on this browser (e.g. iPhone Safari) */
  }
}

function leaveFullscreen() {
  if (document.fullscreenElement) {
    void document.exitFullscreen().catch(() => {});
  }
}

function useViewport() {
  const [vp, setVp] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  useEffect(() => {
    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() =>
        setVp({ w: window.innerWidth, h: window.innerHeight }),
      );
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, []);
  return vp;
}

export default function App() {
  const [seed, setSeed] = useState(() => dateToSeed(new Date()));
  const [isCustomSeed, setIsCustomSeed] = useState(false);
  const [offline, setOffline] = useState(!navigator.onLine);
  // Open directly in focus mode with  https://your-site/?focus=1  (handy for café screens)
  const [focusMode, setFocusMode] = useState(
    () => new URLSearchParams(window.location.search).get('focus') === '1',
  );
  const [idle, setIdle] = useState(false);
  const { w, h } = useViewport();

  // Follow the current 5-minute interval unless the user is viewing a custom (shuffled) seed
  useEffect(() => {
    if (isCustomSeed) return;
    const id = setInterval(() => setSeed(dateToSeed(new Date())), 250);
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

  // Keyboard: Esc leaves focus mode, F toggles it
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && focusMode) {
        setFocusMode(false);
        leaveFullscreen();
      } else if (e.key === 'f' || e.key === 'F') {
        if (focusMode) {
          setFocusMode(false);
          leaveFullscreen();
        } else {
          setFocusMode(true);
          requestFullscreen();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusMode]);

  // If the browser leaves real fullscreen (Esc / F11), leave focus mode too
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) setFocusMode(false);
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  // Focus mode: hide the cursor and the exit button after a few idle seconds
  useEffect(() => {
    if (!focusMode) {
      setIdle(false);
      return;
    }
    let timer = 0;
    const wake = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), IDLE_MS);
    };
    wake();
    const events = ['mousemove', 'pointerdown', 'touchstart', 'keydown'] as const;
    events.forEach((ev) => window.addEventListener(ev, wake));
    return () => {
      window.clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, wake));
    };
  }, [focusMode]);

  // Focus mode: ask the screen not to go to sleep (when the browser allows it)
  useEffect(() => {
    if (!focusMode || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const acquire = async () => {
      try {
        const l = await navigator.wakeLock.request('screen');
        if (cancelled) {
          void l.release();
        } else {
          lock = l;
        }
      } catch {
        /* refused: ignore */
      }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') void acquire();
    };
    void acquire();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      void lock?.release();
    };
  }, [focusMode]);

  const enterFocus = () => {
    setFocusMode(true);
    requestFullscreen();
  };

  const exitFocus = () => {
    setFocusMode(false);
    leaveFullscreen();
  };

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
    : seedToDate(seed).toLocaleString(LOCALE, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });

  const accent = useMemo(() => generateGeometry(seed).palette.colors[0], [seed]);

  // Sizes follow the screen: in focus mode the artwork + clock fill it.
  const artSize = Math.max(
    200,
    Math.round(
      (focusMode ? Math.min(w * 0.92, h * 0.56) : Math.min(w - 48, h * 0.46, 640)) / 10,
    ) * 10,
  );
  const clockFont = Math.round(focusMode ? Math.min(artSize * 0.17, h * 0.11) : artSize * 0.11);
  const labelFont = focusMode ? Math.max(12, Math.round(artSize * 0.025)) : 11;

  return (
    <div
      className={`relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-neutral-950 px-6 py-10 text-neutral-100 ${
        focusMode && idle ? 'cursor-none' : ''
      }`}
    >
      {/* Ambient glow derived from the artwork's own palette */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${accent}14, transparent 70%)`,
        }}
      />

      {!focusMode && (
        <header className="z-10 flex w-full max-w-5xl items-center justify-between">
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
              onClick={enterFocus}
              aria-label="Enter focus mode"
              title="Focus mode (F)"
              className="rounded-full border border-neutral-800 p-2.5 text-neutral-400 transition hover:border-neutral-600 hover:text-white active:scale-95"
            >
              <Maximize2 size={15} />
            </button>
          </div>
        </header>
      )}

      <main
        className="z-10 flex flex-1 flex-col items-center justify-center"
        style={{ gap: focusMode ? Math.round(h * 0.025) : 24 }}
      >
        {!focusMode && (
          <p className="text-center text-sm leading-relaxed text-neutral-400 sm:whitespace-nowrap sm:text-base lg:text-lg">
            {isCustomSeed
              ? 'A one-of-a-kind composition, generated just for you.'
              : 'A new artwork blooms every five minutes. This one exists only now.'}
          </p>
        )}

        <div className="relative">
          <ArtCanvas
            seed={seed}
            size={artSize}
            animate
            animateDuration={1600}
            className={`shadow-2xl shadow-black/60 ring-1 ring-neutral-800/80 ${
              focusMode ? 'rounded-3xl' : 'rounded-2xl'
            }`}
          />
        </div>

        <Clock fontSize={clockFont} width={artSize} showCountdown={!isCustomSeed} />

        <p
          className="font-mono uppercase tracking-[0.25em] text-neutral-500"
          style={{ fontSize: labelFont }}
        >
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
          onClick={exitFocus}
          aria-label="Exit focus mode"
          className={`absolute bottom-6 left-1/2 z-10 -translate-x-1/2 rounded-full border border-neutral-800 bg-neutral-900/60 px-4 py-2 text-xs text-neutral-500 backdrop-blur transition-opacity duration-500 hover:border-neutral-600 hover:text-neutral-300 ${
            idle ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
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
