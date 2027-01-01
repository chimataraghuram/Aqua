import { memo } from 'react';
import Particles from './Particles';

const darkColors = ['#38bdf8', '#22d3ee', '#818cf8'];
const lightColors = ['#0284c7', '#2563eb', '#38bdf8'];

export default memo(function AquaBackground({ dark, compact = false }: { dark: boolean; compact?: boolean }) {
  return <Particles
    particleColors={dark ? darkColors : lightColors}
    particleCount={compact ? 52 : 82}
    particleSpread={11}
    speed={dark ? .067 : .095}
    particleBaseSize={compact ? 125 : 152}
    glow={dark ? .45 : .32}
    twinkle={dark ? .18 : .12}
    moveParticlesOnHover={!compact}
    hoverEffect="parallax"
    sizeRandomness={.85}
    cameraDistance={18}
    pixelRatio={1.25}
    clickBurst={false}
    intro={false}
    opacity={dark ? .82 : .72}
    lightMode={!dark}
  />;
});
