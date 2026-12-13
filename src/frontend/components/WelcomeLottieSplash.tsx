import { useEffect, useRef, useState } from 'react';
import lottie from 'lottie-web';
import welcomeAnimationData from '../welcome/welcome-lottie.json';

interface WelcomeLottieSplashProps {
  dark: boolean;
  speed?: number;
  fallbackMs?: number;
  onDone: () => void;
}

export default function WelcomeLottieSplash({
  dark,
  speed = 1.8,
  fallbackMs = 5000,
  onDone,
}: WelcomeLottieSplashProps) {
  const [fading, setFading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const anim = lottie.loadAnimation({
      container: el,
      renderer: 'svg',
      loop: false,
      autoplay: true,
      animationData: welcomeAnimationData,
    });
    anim.setSpeed(speed);

    let doneTimer: number | undefined;
    const handleComplete = () => {
      setFading(true);
      doneTimer = window.setTimeout(onDone, 400);
    };
    anim.addEventListener('complete', handleComplete);

    const fallbackTimer = window.setTimeout(handleComplete, fallbackMs);

    return () => {
      anim.removeEventListener('complete', handleComplete);
      anim.destroy();
      window.clearTimeout(fallbackTimer);
      if (doneTimer !== undefined) window.clearTimeout(doneTimer);
    };
  }, [speed, fallbackMs, onDone]);

  return (
    <div
      onClick={onDone}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') onDone();
      }}
      aria-label="Skip welcome intro"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        background: dark
          ? 'radial-gradient(circle at 50% 45%, rgba(15, 23, 42, 0.98), #020617)'
          : 'radial-gradient(circle at 50% 45%, #ffffff, #e0f2fe)',
        opacity: fading ? 0 : 1,
        transform: fading ? 'scale(0.985)' : 'scale(1)',
        transition: 'opacity 0.4s cubic-bezier(0.22, 1, 0.36, 1), transform 0.4s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <div
        ref={containerRef}
        style={{
          width: 'min(520px, 82vw)',
          height: 'auto',
          filter: dark ? 'invert(1) brightness(1.15)' : 'none',
        }}
      />
    </div>
  );
}
