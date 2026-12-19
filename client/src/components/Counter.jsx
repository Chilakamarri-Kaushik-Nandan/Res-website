import { useEffect, useRef, useState } from "react";

// Animates a number counting up the first time it scrolls into view.
export default function Counter({ end, decimals = 0, suffix = "" }) {
  const ref = useRef(null);
  const [value, setValue] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now(), duration = 1400;
      const tick = now => {
        const p = Math.min((now - start) / duration, 1);
        setValue(end * (1 - Math.pow(1 - p, 3))); // ease-out cubic
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [end]);
  return <span ref={ref}>{value.toFixed(decimals)}{suffix}</span>;
}
