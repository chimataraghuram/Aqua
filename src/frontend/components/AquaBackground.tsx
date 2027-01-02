import { memo } from 'react';
import Particles from './Particles';
import { useActiveSeasonalTheme } from './winter/seasonal/useSeasonalTheme';

const darkColors = ['#38bdf8', '#22d3ee', '#818cf8'];
const lightColors = ['#0284c7', '#2563eb', '#38bdf8'];
const darkBackdrop = {
  background:
    'radial-gradient(circle at 15% 15%, rgba(14, 165, 233, 0.16) 0%, transparent 45%), ' +
    'radial-gradient(circle at 85% 20%, rgba(99, 102, 241, 0.14) 0%, transparent 45%), ' +
    'radial-gradient(circle at 70% 85%, rgba(6, 182, 212, 0.12) 0%, transparent 50%), ' +
    'linear-gradient(135deg, #030712 0%, #090d16 55%, #0c1224 100%)',
  backgroundColor: '#030712',
} as const;
const lightBackdrop = {
  background:
    'radial-gradient(circle at 15% 15%, rgba(56, 189, 248, 0.32) 0%, transparent 45%), ' +
    'radial-gradient(circle at 85% 20%, rgba(99, 102, 241, 0.22) 0%, transparent 45%), ' +
    'radial-gradient(circle at 75% 85%, rgba(14, 165, 233, 0.24) 0%, transparent 50%), ' +
    'linear-gradient(135deg, #e0f2fe 0%, #dbeafe 45%, #ede9fe 100%)',
  backgroundColor: '#e0f2fe',
} as const;

export default memo(function AquaBackground({ dark, compact = false }: { dark: boolean; compact?: boolean }) {
  const activeFestival = useActiveSeasonalTheme();
  const backdrop = dark ? darkBackdrop : lightBackdrop;

  if (activeFestival) {
    return (
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 0,
          ...backdrop,
        }}
      />
    );
  }

  return <Particles
    particleColors={dark ? darkColors : lightColors}
    particleCount={compact ? 26 : 115}
    particleSpread={11}
    speed={dark ? .067 : .095}
    particleBaseSize={compact ? 120 : 148}
    glow={dark ? .45 : .32}
    twinkle={dark ? .18 : .12}
    moveParticlesOnHover={!compact}
    hoverEffect="parallax"
    sizeRandomness={.85}
    cameraDistance={18}
    pixelRatio={1}
    clickBurst={false}
    intro={false}
    opacity={dark ? .82 : .72}
    lightMode={!dark}
    style={backdrop}
  />;
});
