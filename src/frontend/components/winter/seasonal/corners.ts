import type { WinterVariant } from '../config';
import type { FestivalId, SeasonalEvent } from './types';

interface FestivalGarland {
  left: readonly string[];
  right: readonly string[];
  particles: readonly string[];
  accent: string;
  secondary: string;
}

const FESTIVAL_GARLAND: Record<FestivalId, FestivalGarland> = {
  christmas: {
    left: ['🎄', '🔔', '🎁', '❄️'],
    right: ['❄️', '🎀', '🔔', '🎄'],
    particles: ['✨', '❄️', '🎄', '🔔', '🎁'],
    accent: '#dc2626',
    secondary: '#15803d',
  },
  'new-year': {
    left: ['🎆', '✨', '🎊', '🥂'],
    right: ['🎉', '2027', '✨', '🎆'],
    particles: ['🎉', '✨', '🎊', '🎆'],
    accent: '#0ea5e9',
    secondary: '#fbbf24',
  },
  sankranti: {
    left: ['🪁', '☀️', '🌾', '🍯'],
    right: ['🌾', '✨', '🪁', '🌻'],
    particles: ['🪁', '✨', '🌾', '☀️', '🌻'],
    accent: '#f59e0b',
    secondary: '#ea580c',
  },
  'maha-shivaratri': {
    left: ['🔱', '🌙', '🔔', '✨'],
    right: ['✨', '🕉️', '🪔', '🌙'],
    particles: ['✨', '🌙', '💜', '🔱', '🪔'],
    accent: '#6366f1',
    secondary: '#38bdf8',
  },
  holi: {
    left: ['🌈', '🩷', '💛', '🎨'],
    right: ['🩵', '💜', '🧡', '✨'],
    particles: ['🩷', '💛', '🩵', '💜', '🧡', '✨'],
    accent: '#ec4899',
    secondary: '#8b5cf6',
  },
  ugadi: {
    left: ['🌿', '🥭', '🌼', '✨'],
    right: ['🌸', '🌿', '🌼', '🌺'],
    particles: ['🌿', '🌼', '✨', '🌸', '🥭'],
    accent: '#16a34a',
    secondary: '#facc15',
  },
  'rama-navami': {
    left: ['🪔', '🌸', '🏹', '✨'],
    right: ['🌼', '🪔', '🌺', '🏹'],
    particles: ['🌸', '✨', '🪔', '🌼', '🏹'],
    accent: '#f97316',
    secondary: '#facc15',
  },
  'raksha-bandhan': {
    left: ['🧵', '🌸', '💝', '✨'],
    right: ['🎀', '💖', '✨', '🧵'],
    particles: ['✨', '💝', '🌸', '🎀', '💖'],
    accent: '#f43f5e',
    secondary: '#fbbf24',
  },
  janmashtami: {
    left: ['🦚', '🪈', '✨', '💙'],
    right: ['🌼', '🧈', '🦚', '✨'],
    particles: ['🦚', '✨', '💙', '🌼', '🪈'],
    accent: '#0284c7',
    secondary: '#10b981',
  },
  'ganesh-chaturthi': {
    left: ['🌺', '🐘', '🪔', '✨'],
    right: ['🪔', '🌼', '🍬', '🌺'],
    particles: ['🌺', '✨', '🪔', '🌼', '🐘'],
    accent: '#ea580c',
    secondary: '#facc15',
  },
  navaratri: {
    left: ['🪔', '🌺', '💃', '✨'],
    right: ['✨', '🌺', '🥁', '🪔'],
    particles: ['✨', '🌺', '🪔', '💃', '🥁'],
    accent: '#e11d48',
    secondary: '#f59e0b',
  },
  dussehra: {
    left: ['🏹', '🌼', '🔥', '✨'],
    right: ['✨', '🌼', '🪔', '🏹'],
    particles: ['🌼', '✨', '🏹', '🔥', '🪔'],
    accent: '#f59e0b',
    secondary: '#dc2626',
  },
  diwali: {
    left: ['🪔', '✨', '🎆', '💫'],
    right: ['💫', '🎇', '✨', '🪔'],
    particles: ['🪔', '✨', '🎆', '🎇', '💫'],
    accent: '#fbbf24',
    secondary: '#f97316',
  },
};

function spawnBurst(x: number, y: number, particles: readonly string[], count: number) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < count; i += 1) {
    const el = document.createElement('span');
    el.className = 'festival-burst-particle';
    el.textContent = particles[i % particles.length];
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const dist = 28 + Math.random() * 44;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.setProperty('--bx', `${Math.round(Math.cos(angle) * dist)}px`);
    el.style.setProperty('--by', `${Math.round(Math.sin(angle) * dist - 14)}px`);
    document.body.appendChild(el);
    window.setTimeout(() => el.remove(), 750);
  }
}

export function mountFestivalCorners(
  host: HTMLElement,
  event: SeasonalEvent,
  variant: WinterVariant,
): { dispose: () => void } {
  const festivalId = (event.festival ?? 'christmas') as FestivalId;
  const decor = FESTIVAL_GARLAND[festivalId] ?? FESTIVAL_GARLAND.christmas;
  const isPopup = variant === 'popup';

  const garland = document.createElement('div');
  garland.className = `festival-garland${isPopup ? ' is-popup' : ''}`;
  garland.setAttribute('aria-hidden', 'true');
  garland.style.setProperty('--festival-accent', decor.accent);
  garland.style.setProperty('--festival-secondary', decor.secondary);
  if (isPopup && festivalId === 'christmas') {
    garland.classList.add('has-snow-patches');
  }

  const buildCluster = (side: 'left' | 'right', items: readonly string[]) => {
    const cluster = document.createElement('div');
    cluster.className = `festival-garland-cluster festival-garland-${side}`;
    items.forEach((symbol, index) => {
      const drop = document.createElement('div');
      drop.className = 'festival-drop';
      const popupDropLengths = [20, 34, 24, 30];
      drop.style.setProperty('--drop-len', `${isPopup ? popupDropLengths[index % popupDropLengths.length] : 22 + (index % 3) * 18}px`);
      drop.style.setProperty('--sway-delay', `${index * 0.35}s`);

      const cord = document.createElement('span');
      cord.className = 'festival-drop-cord';
      const charm = document.createElement('span');
      charm.className = 'festival-drop-charm';
      charm.textContent = symbol;

      drop.appendChild(cord);
      drop.appendChild(charm);

      const triggerSwing = () => {
        drop.classList.remove('is-swinging');
        void drop.offsetWidth;
        drop.classList.add('is-swinging');
      };
      drop.addEventListener('pointerenter', triggerSwing);
      drop.addEventListener('pointerdown', triggerSwing);
      drop.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerSwing();
        const rect = charm.getBoundingClientRect();
        spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, decor.particles, isPopup ? 5 : 9);
      });

      cluster.appendChild(drop);
    });
    return cluster;
  };

  garland.appendChild(buildCluster('left', decor.left));
  garland.appendChild(buildCluster('right', decor.right));
  host.appendChild(garland);

  const onButtonClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    const button = target?.closest?.('button');
    if (!button) return;
    spawnBurst(e.clientX, e.clientY, decor.particles, isPopup ? 4 : 6);
  };
  document.addEventListener('click', onButtonClick, { passive: true });

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const proximityRadius = isPopup ? 44 : 64;
  const lastProximitySwing = new WeakMap<HTMLElement, number>();
  const onPointerMove = (e: PointerEvent) => {
    if (reducedMotion) return;
    const drops = garland.querySelectorAll<HTMLElement>('.festival-drop');
    const now = performance.now();
    drops.forEach((drop) => {
      const charm = drop.querySelector<HTMLElement>('.festival-drop-charm');
      if (!charm) return;
      const rect = charm.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
      if (dist <= proximityRadius) {
        const last = lastProximitySwing.get(drop) ?? 0;
        if (now - last > 550) {
          lastProximitySwing.set(drop, now);
          drop.classList.remove('is-swinging');
          void drop.offsetWidth;
          drop.classList.add('is-swinging');
        }
      }
    });
  };
  document.addEventListener('pointermove', onPointerMove, { passive: true });

  return {
    dispose() {
      document.removeEventListener('click', onButtonClick);
      document.removeEventListener('pointermove', onPointerMove);
      garland.remove();
    },
  };
}
