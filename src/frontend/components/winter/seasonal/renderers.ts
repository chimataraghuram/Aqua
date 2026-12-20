import type { WinterVariant } from '../config';
import { createFestivalScene } from '../festival-engine';
import { createNewYearScene } from '../new-year-engine';
import { createWinterScene } from '../snow-engine';
import type { SeasonalEvent } from './types';

export type SeasonalRenderer = (
  host: HTMLDivElement,
  canvas: HTMLCanvasElement,
  variant: WinterVariant,
  event: SeasonalEvent,
) => () => void;

/**
 * Maps each bundled effect preset name to its Canvas renderer. Future themes
 * can add a renderer here without changing the scheduler, React integration,
 * or any core Aqua UI.
 */
export const SEASONAL_RENDERERS: Record<string, SeasonalRenderer> = {
  'winter-snow': (host, canvas, variant, event) =>
    createWinterScene(host, canvas, { variant, event }),
  'new-year-celebration': (host, canvas, variant, event) =>
    createNewYearScene(host, canvas, { variant, event }),
  'new-year-annual': (host, canvas, variant, event) =>
    createFestivalScene(host, canvas, { variant, event }),
  'sankranti-harvest': (host, canvas, variant, event) =>
    createFestivalScene(host, canvas, { variant, event }),
  festival: (host, canvas, variant, event) =>
    createFestivalScene(host, canvas, { variant, event }),
};
