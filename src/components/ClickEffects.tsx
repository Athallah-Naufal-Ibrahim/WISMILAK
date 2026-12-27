import { useEffect, useRef, useState } from 'react';

interface Burst {
  id: number;
  x: number;
  y: number;
}

const SPARK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

/**
 * Lightweight non-blocking golden ripple + spark burst on pointer clicks/taps.
 */
export function ClickEffects() {
  const [bursts, setBursts] = useState<Burst[]>([]);
  const idRef = useRef(0);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const handlePointerDown = (event: PointerEvent) => {
      const id = ++idRef.current;
      const x = event.clientX;
      const y = event.clientY;
      setBursts((prev) => [...prev.slice(-5), { id, x, y }]);
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((item) => item.id !== id));
      }, 560);
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  if (bursts.length === 0) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {bursts.map((burst) => (
        <div
          key={burst.id}
          className="absolute"
          style={{ left: `${burst.x}px`, top: `${burst.y}px` }}
        >
          <span className="click-ripple-wave absolute block h-10 w-10 rounded-full border border-[#f7d982]/85" />
          {SPARK_ANGLES.map((angle) => (
            <span
              key={angle}
              className="click-spark-line absolute block h-[2px] w-3 rounded-full bg-gradient-to-r from-[#fce292] to-transparent"
              style={{ '--spark-angle': `${angle}deg` } as React.CSSProperties}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
