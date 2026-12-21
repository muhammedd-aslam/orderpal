import { useEffect, useRef, useState } from 'react';

export default function CountUp({ to = 0, format = (n) => n, ms = 600 }) {
  const [v, setV] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const a = from.current;
    let raf, start;
    const tick = (t) => {
      start ??= t;
      const p = Math.min((t - start) / ms, 1);
      const val = Math.round(a + (to - a) * (1 - Math.pow(1 - p, 3)));
      from.current = val;
      setV(val);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return <>{format(v)}</>;
}