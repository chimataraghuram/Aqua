/**
 * Master switch for all seasonal visual effects, independent of the seasonal
 * schedule. Set to false (or pass `enabled={false}` to <WinterEffects />) to
 * turn decorations off without touching the core UI or seasonal registry.
 */
export const WINTER_EFFECTS_ENABLED = true;

export type WinterVariant = 'popup' | 'page';
