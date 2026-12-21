import { useEffect, useRef } from 'react';

export default function useTilt() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const clamp = (v, m) => Math.max(-m, Math.min(m, v));
    const set = (ry, rx) => { el.style.setProperty('--ry', ry + 'deg'); el.style.setProperty('--rx', rx + 'deg'); };
    const onOrient = (e) => set(clamp((e.gamma || 0) / 2, 18), clamp(((e.beta || 45) - 45) / -2, 18));
    const onMove = (e) => set((e.clientX / window.innerWidth - 0.5) * 24, -(e.clientY / window.innerHeight - 0.5) * 24);
    window.addEventListener('deviceorientation', onOrient);
    window.addEventListener('pointermove', onMove);
    return () => {
      window.removeEventListener('deviceorientation', onOrient);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);
  return ref;
}