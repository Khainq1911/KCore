'use client';

import { useEffect, useRef } from 'react';

export function CursorFollower() {
  const glowRef = useRef<HTMLDivElement>(null);
  const particlesRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number | null>(null);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const previous = targetRef.current;
      const deltaX = Math.max(-90, Math.min(90, (event.clientX - previous.x) * 0.35));
      const deltaY = Math.max(-90, Math.min(90, (event.clientY - previous.y) * 0.35));
      targetRef.current = { x: event.clientX, y: event.clientY };
      glowRef.current?.classList.add('is-visible');
      particlesRef.current?.style.setProperty('--cursor-dx', `${deltaX}px`);
      particlesRef.current?.style.setProperty('--cursor-dy', `${deltaY}px`);

      if (frameRef.current === null) {
        frameRef.current = requestAnimationFrame(animate);
      }
    };

    const animate = () => {
      const current = currentRef.current;
      const target = targetRef.current;
      current.x += (target.x - current.x) * 0.18;
      current.y += (target.y - current.y) * 0.18;

      const position = `translate3d(${current.x}px, ${current.y}px, 0)`;
      glowRef.current?.style.setProperty('transform', `${position} translate(-50%, -50%)`);
      particlesRef.current?.style.setProperty('transform', position);

      if (Math.abs(target.x - current.x) > 0.1 || Math.abs(target.y - current.y) > 0.1) {
        frameRef.current = requestAnimationFrame(animate);
      } else {
        frameRef.current = null;
      }
    };

    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
  }, []);

  return (
    <>
      <div ref={glowRef} className="cursor-follower-glow" aria-hidden="true" />
      <div ref={particlesRef} className="cursor-antigravity" aria-hidden="true">
        {Array.from({ length: 8 }, (_, index) => <span key={index} />)}
      </div>
    </>
  );
}
