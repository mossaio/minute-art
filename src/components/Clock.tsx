import { useEffect, useState } from 'react';

// Must match INTERVAL_MS in App.tsx (one new artwork every 5 minutes).
const INTERVAL_MS = 5 * 60 * 1000;

interface ClockProps {
  /** Font size of the main time, in px. Everything else scales from it. */
  fontSize: number;
  /** Width of the timeline in px (App passes the artwork's width). */
  width: number;
  /** Show the "Next artwork in m:ss" line. */
  showCountdown?: boolean;
}

const pad = (n: number) => String(n).padStart(2, '0');

function formatCountdown(ms: number) {
  const total = Math.ceil(ms / 1000);
  return `${Math.floor(total / 60)}:${pad(total % 60)}`;
}

export function Clock({ fontSize, width, showCountdown = true }: ClockProps) {
  const [now, setNow] = useState(() => new Date());

  // Tick exactly on each new second so the displayed seconds never skip or lag.
  useEffect(() => {
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(() => {
        setNow(new Date());
        schedule();
      }, 1000 - (Date.now() % 1000) + 5);
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, []);

  // Progress through the current 5-minute window (same epoch-based window
  // that App.tsx uses to pick the artwork).
  const elapsed = Math.floor((now.getTime() % INTERVAL_MS) / 1000) * 1000;
  const remaining = INTERVAL_MS - elapsed;
  const wrapped = elapsed === 0;
  // Aim one second ahead so the bar glides continuously between ticks.
  const pct = wrapped ? 0 : Math.min(100, ((elapsed + 1000) / INTERVAL_MS) * 100);

  const barHeight = Math.max(2, Math.round(fontSize * 0.05));

  return (
    <div
      className="flex select-none flex-col items-center"
      style={{ width, gap: Math.round(fontSize * 0.22) }}
    >
      <div
        className="font-mono leading-none tabular-nums text-neutral-100"
        style={{ fontSize, letterSpacing: '0.1em' }}
      >
        <span>
          {pad(now.getHours())}:{pad(now.getMinutes())}
        </span>
        <span className="text-neutral-500" style={{ fontSize: '0.55em' }}>
          :{pad(now.getSeconds())}
        </span>
      </div>

      <div
        className="w-full overflow-hidden rounded-full bg-neutral-800"
        style={{ height: barHeight }}
      >
        <div
          className="h-full rounded-full bg-neutral-400"
          style={{
            width: `${pct}%`,
            transition: wrapped ? 'none' : 'width 1s linear',
          }}
        />
      </div>

      {showCountdown && (
        <span
          className="font-mono uppercase tabular-nums text-neutral-500"
          style={{ fontSize: Math.max(11, Math.round(fontSize * 0.2)), letterSpacing: '0.25em' }}
        >
          Next artwork in {formatCountdown(remaining)}
        </span>
      )}
    </div>
  );
}
