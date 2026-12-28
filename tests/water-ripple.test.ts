import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  WATER_RIPPLE_CLEANUP_MS,
  WATER_RIPPLE_DIAMETER_PX,
  WATER_RIPPLE_DURATION_MS,
  WATER_RIPPLE_MAX_INSTANCES,
  WATER_RIPPLE_SECONDARY_DELAY_MS,
  isWaterRippleEligible,
  mountWaterRipple,
} from '../src/frontend/components/winter/seasonal/water-ripple';

class FakeStyle {
  readonly properties = new Map<string, string>();
  setProperty(name: string, value: string) {
    this.properties.set(name, value);
  }
}

class FakeElement {
  className = '';
  readonly attributes = new Map<string, string>();
  readonly style = new FakeStyle();
  readonly children: FakeElement[] = [];
  parent: FakeElement | null = null;
  removed = false;
  excluded = false;
  isAction = false;
  disabled = false;
  label = '';
  tagName: string;

  constructor(tagName = 'span') {
    this.tagName = tagName;
  }

  addEventListener() {}
  removeEventListener() {}
  dispatchEvent(): boolean { return true; }

  closest(selector: string): FakeElement | null {
    if (selector.includes('[contenteditable]') && selector.includes('.privacy-zone')) {
      return this.excluded ? this : null;
    }
    if (selector.includes('[role="button"]') || selector.includes('summary')) {
      return this.isAction ? this : null;
    }
    return null;
  }

  matches(selector: string): boolean {
    return selector.includes('disabled') ? this.disabled : false;
  }

  getAttribute(name: string): string | null {
    if (name === 'aria-label') return this.label || null;
    return this.attributes.get(name) ?? null;
  }

  get textContent(): string {
    return this.label;
  }

  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }

  appendChild(child: FakeElement) {
    child.parent = this;
    this.children.push(child);
    return child;
  }

  remove() {
    this.removed = true;
    if (!this.parent) return;
    const index = this.parent.children.indexOf(this);
    if (index >= 0) this.parent.children.splice(index, 1);
    this.parent = null;
  }
}

interface ListenerRecord {
  type: string;
  listener: (event: MouseEvent) => void;
  options: unknown;
}

function createFakeEnvironment(reducedMotion = false) {
  const listeners = new Map<string, ListenerRecord[]>();
  const body = new FakeElement('body');
  const document = {
    body,
    documentElement: body,
    createElement: (tagName: string) => new FakeElement(tagName),
    addEventListener: (type: string, listener: (event: MouseEvent) => void, options: unknown) => {
      const entries = listeners.get(type) ?? [];
      entries.push({ type, listener, options });
      listeners.set(type, entries);
    },
    removeEventListener: (type: string, listener: (event: MouseEvent) => void) => {
      const entries = listeners.get(type) ?? [];
      listeners.set(type, entries.filter(entry => entry.listener !== listener));
    },
  };
  const window = {
    matchMedia: vi.fn((query: string) => ({
      matches: reducedMotion && query.includes('prefers-reduced-motion'),
      media: query,
    })),
    getSelection: () => ({ toString: () => '' }),
    setTimeout: (handler: () => void, delay?: number) => globalThis.setTimeout(handler, delay),
    clearTimeout: (handle: ReturnType<typeof setTimeout>) => globalThis.clearTimeout(handle),
  };
  const click = (target: FakeElement, init: Partial<MouseEvent> = {}) => {
    const event = {
      target,
      detail: 1,
      button: 0,
      clientX: 42,
      clientY: 73,
      ...init,
    } as unknown as MouseEvent;
    for (const entry of [...(listeners.get('click') ?? [])]) entry.listener(event);
  };
  return { document, window, body, listeners, click };
}

describe('normal-day water ripple', () => {
  const originalElement = globalThis.Element;
  const originalDocument = globalThis.document;
  const originalWindow = globalThis.window;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('Element', FakeElement);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    if (originalElement) vi.stubGlobal('Element', originalElement);
    if (originalDocument) vi.stubGlobal('document', originalDocument);
    if (originalWindow) vi.stubGlobal('window', originalWindow);
  });

  it('uses a luminous 168px 3-ring design with staggered delays and bounded cleanup', () => {
    expect(WATER_RIPPLE_DIAMETER_PX).toBeGreaterThanOrEqual(160);
    expect(WATER_RIPPLE_DIAMETER_PX).toBeLessThanOrEqual(180);
    expect(WATER_RIPPLE_DURATION_MS).toBeGreaterThanOrEqual(800);
    expect(WATER_RIPPLE_DURATION_MS).toBeLessThanOrEqual(950);
    expect(WATER_RIPPLE_SECONDARY_DELAY_MS).toBeGreaterThanOrEqual(75);
    expect(WATER_RIPPLE_SECONDARY_DELAY_MS).toBeLessThanOrEqual(95);
    expect(WATER_RIPPLE_CLEANUP_MS).toBeGreaterThan(
      WATER_RIPPLE_DURATION_MS + WATER_RIPPLE_SECONDARY_DELAY_MS * 2,
    );
    expect(WATER_RIPPLE_MAX_INSTANCES).toBeGreaterThan(0);
    expect(WATER_RIPPLE_MAX_INSTANCES).toBeLessThanOrEqual(8);
  });

  it('allows safe primary clicks and excludes keyboard, secondary, selected and sensitive targets', () => {
    expect(isWaterRippleEligible(null)).toBe(false);

    const plain = new FakeElement('div');
    expect(isWaterRippleEligible(plain, { detail: 1, button: 0 })).toBe(true);
    expect(isWaterRippleEligible(plain, { detail: 0, button: 0 })).toBe(false);
    expect(isWaterRippleEligible(plain, { detail: 1, button: 2 })).toBe(false);
    expect(isWaterRippleEligible(plain, { detail: 1, button: 0, selectionText: 'text' })).toBe(false);

    const sensitive = new FakeElement('input');
    sensitive.excluded = true;
    expect(isWaterRippleEligible(sensitive)).toBe(false);

    const disabledButton = new FakeElement('button');
    disabledButton.isAction = true;
    disabledButton.disabled = true;
    expect(isWaterRippleEligible(disabledButton)).toBe(false);

    const destructiveButton = new FakeElement('button');
    destructiveButton.isAction = true;
    destructiveButton.label = 'Delete account';
    expect(isWaterRippleEligible(destructiveButton)).toBe(false);

    const safeButton = new FakeElement('button');
    safeButton.isAction = true;
    safeButton.label = 'Save changes';
    expect(isWaterRippleEligible(safeButton)).toBe(true);
  });

  it('mounts through the shared single document listener and renders two rings at the pointer', () => {
    const env = createFakeEnvironment();
    vi.stubGlobal('document', env.document);
    vi.stubGlobal('window', env.window);

    const dispose = mountWaterRipple();
    expect(env.listeners.get('click')).toHaveLength(1);
    expect(env.listeners.get('click')?.[0]?.options).toEqual({ capture: true, passive: true });

    env.click(new FakeElement('button'), { clientX: 120, clientY: 64 });
    expect(env.body.children).toHaveLength(1);
    const ripple = env.body.children[0];
    expect(ripple.className).toBe('aqua-water-ripple');
    expect(ripple.getAttribute('aria-hidden')).toBe('true');
    expect(ripple.style.properties.get('--aqua-ripple-x')).toBe('120px');
    expect(ripple.style.properties.get('--aqua-ripple-y')).toBe('64px');
    expect(ripple.style.properties.get('--aqua-ripple-size')).toBe('168px');
    expect(ripple.style.properties.get('--aqua-ripple-duration')).toBe('860ms');
    expect(ripple.style.properties.get('--aqua-ripple-delay')).toBe('85ms');
    expect(ripple.children.map(child => child.className)).toEqual([
      'aqua-water-ripple-core',
      'aqua-water-ripple-ring',
      'aqua-water-ripple-ring is-secondary',
      'aqua-water-ripple-ring is-tertiary',
    ]);
    for (const ring of ripple.children) {
      expect(ring.getAttribute('aria-hidden')).toBe('true');
    }

    // Excluded interactions leave the DOM untouched.
    const excluded = new FakeElement('input');
    excluded.excluded = true;
    env.click(excluded);
    env.click(new FakeElement('button'), { detail: 0 });
    env.click(new FakeElement('button'), { button: 2 });
    expect(env.body.children).toHaveLength(1);

    vi.advanceTimersByTime(WATER_RIPPLE_CLEANUP_MS);
    expect(env.body.children).toHaveLength(0);
    dispose();
    expect(env.listeners.get('click')).toHaveLength(0);
  });

  it('caps simultaneous ripples and removes active elements on unmount', () => {
    const env = createFakeEnvironment();
    vi.stubGlobal('document', env.document);
    vi.stubGlobal('window', env.window);

    const dispose = mountWaterRipple();
    const target = new FakeElement('button');
    for (let index = 0; index < WATER_RIPPLE_MAX_INSTANCES + 4; index += 1) {
      env.click(target, { clientX: index, clientY: index });
    }
    expect(env.body.children).toHaveLength(WATER_RIPPLE_MAX_INSTANCES);
    expect(env.body.children[0]?.style.properties.get('--aqua-ripple-x')).toBe('4px');

    dispose();
    expect(env.body.children).toHaveLength(0);
    vi.advanceTimersByTime(WATER_RIPPLE_CLEANUP_MS * 2);
    expect(env.body.children).toHaveLength(0);
  });

  it('shares one listener across concurrent mounts and cleans up when the last surface unmounts', () => {
    const env = createFakeEnvironment();
    vi.stubGlobal('document', env.document);
    vi.stubGlobal('window', env.window);

    const disposeA = mountWaterRipple();
    const disposeB = mountWaterRipple();
    expect(env.listeners.get('click')).toHaveLength(1);

    disposeA();
    disposeA();
    expect(env.listeners.get('click')).toHaveLength(1);

    env.click(new FakeElement('button'));
    expect(env.body.children).toHaveLength(1);

    disposeB();
    expect(env.listeners.get('click')).toHaveLength(0);
    expect(env.body.children).toHaveLength(0);
  });

  it('does not mount a listener when reduced motion is preferred', () => {
    const env = createFakeEnvironment(true);
    vi.stubGlobal('document', env.document);
    vi.stubGlobal('window', env.window);

    const dispose = mountWaterRipple();
    expect(env.listeners.get('click') ?? []).toHaveLength(0);
    env.click(new FakeElement('button'));
    expect(env.body.children).toHaveLength(0);
    dispose();
  });
});
