import { useEffect, useState } from 'react';

interface ClockProps {
  prominent?: boolean;
}

function format(d: Date) {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function msIntoInterval(d: Date) {
  return d.getSeconds() * 1000 + d.getMilliseconds();
}

export function Clock({ prominent = false }: ClockProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const pct = (msIntoInterval(now) / (5 * 60 * 1000)) * 100;

  return (
    <div className="flex flex-col items-center gap-3 select-none">
      <span
        className={`font-mono tabular-nums tracking-[0.18em] transition-all duration-500 ${
          prominent ? 'text-5xl text-neutral-100 sm:text-6xl' : 'text-3xl text-neutral-200'
        }`}
      >
        {format(now)}
      </span>
      <div className="h-px w-40 overflow-hidden rounded-full bg-neutral-800">
        <div
          className="h-full bg-neutral-500 transition-all duration-1000 ease-linear"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
