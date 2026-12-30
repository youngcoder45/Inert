import { useEffect, useState } from 'react';

interface LoadingScreenProps {
  onDone: () => void;
}

const CARDS = [
  { letter: 'A', slotClass: 'loader-card-a' },
  { letter: 'B', slotClass: 'loader-card-b' },
  { letter: 'C', slotClass: 'loader-card-c' },
  { letter: 'D', slotClass: 'loader-card-d' },
] as const;

/** Short boot sequence for the homepage: cards drop in, settle, then the curtain lifts. */
export default function LoadingScreen({ onDone }: LoadingScreenProps) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onDone();
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const leaveTimer = window.setTimeout(() => setLeaving(true), 1280);
    const doneTimer = window.setTimeout(() => {
      document.body.style.overflow = previousOverflow;
      onDone();
    }, 1720);
    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
      document.body.style.overflow = previousOverflow;
    };
  }, [onDone]);

  return (
    <div
      className={`loading-screen${leaving ? ' is-leaving' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Loading CSS Physics Playground"
    >
      <div className="loading-stage" aria-hidden="true">
        <div className="loader-orbit" />
        {CARDS.map((card) => (
          <div key={card.letter} className={`loader-card ${card.slotClass}`}>
            <span>{card.letter}</span>
            <i />
          </div>
        ))}
      </div>
      <div className="loading-copy">
        <p className="loading-brand">CSS Physics Playground</p>
        <p className="loading-status">{leaving ? 'Ready' : 'Warming the springs'}</p>
        <div className="loading-track" aria-hidden="true">
          <span className="loading-bar" />
        </div>
      </div>
    </div>
  );
}
